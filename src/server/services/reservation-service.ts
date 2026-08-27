import { db } from "~/server/db";
import type { Prisma } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { ReservationStatus } from "@prisma/client";
import { calculateFolioBalance } from "./folio-service";
import { getDayOfWeek } from "~/lib/get-day-of-week";
import { RateType } from "@prisma/client";
import { ChargeType } from "@prisma/client";
import type {
  CreateReservationInput,
  GetAllReservationsInput,
  UpdateReservationInput,
  CancelReservationInput,
  ExtendReservationInput,
  CheckInReservationInput,
  CheckOutReservationInput,
  ConfirmOnlineReservationInput,
  MarkNoShowInput,
} from "../validations/reservation-validation";

import { getAvailableRooms } from "./availability-service";
import {
  resolveNightlyRates,
  resolveHourlyRate,
  getApplicablePromotions,
  getApplicableDiscounts,
  getApplicableTaxes,
} from "./pricing-service";

import { calculateReservationTotals } from "./billing-service";
import { getGuestById } from "./guest-service";
import { getRoomTypeById } from "./room-type-service";
import type {
  ReservationPricingResult,
  ReservationUpdateData,
  ReservationPricingRequest,
  BuildReservationDatesInput,
  BuildReservationDatesResult,
} from "../types/reservation-types";
import { addHours } from "date-fns";
import type { ReservationRate } from "../types/reservation-types";
import { BookingSource } from "@prisma/client";

export const HOTEL_CHECK_IN_HOUR = 14; // 2:00 PM
export const HOTEL_CHECK_OUT_HOUR = 12; // 12:00 PM

export async function createReservation(
  data: CreateReservationInput,
  currentUserId: string,
) {
  await getGuestById(data.guestId);
  await getRoomTypeById(data.roomTypeId);

  const pricing = await buildReservationPricing(data);

  return createReservationTransaction(data, pricing, currentUserId);
}

export async function updateReservation(
  data: UpdateReservationInput,
  updatedByUserId: string,
) {
  // 1. Validate reservation exists
  const reservation = await getReservationById(data.reservationId);

  // 2. Validate guest exists
  await getGuestById(data.guestId);

  // 3. Validate room type exists
  await getRoomTypeById(data.roomTypeId);

  // 4. Recalculate pricing while excluding the current reservation
  const pricing = await buildReservationPricing({
    ...data,
    excludeReservationId: reservation.id,
  });

  // 5. Persist everything
  return updateReservationTransaction(
    reservation.id,
    data,
    pricing,
    updatedByUserId,
  );
}

export async function cancelReservation(
  data: CancelReservationInput,
  cancelledByUserId: string,
) {
  const reservation = await getReservationById(data.reservationId);

  switch (reservation.status) {
    case ReservationStatus.CANCELLED:
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Reservation has already been cancelled.",
      });

    case ReservationStatus.CHECKED_OUT:
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Checked-out reservations cannot be cancelled.",
      });

    case ReservationStatus.NO_SHOW:
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "No-show reservations cannot be cancelled.",
      });

    case ReservationStatus.CHECKED_IN:
      throw new TRPCError({
        code: "BAD_REQUEST",
        message:
          "Checked-in reservations cannot be cancelled — use early check-out instead.",
      });
  }

  return cancelReservationTransaction(
    reservation.id,
    reservation.status,
    data.reason,
    cancelledByUserId,
  );
}

export async function extendReservation(
  data: ExtendReservationInput,
  updatedByUserId: string,
) {
  const reservation = await getReservationById(data.reservationId);

  if (
    reservation.status !== ReservationStatus.CONFIRMED &&
    reservation.status !== ReservationStatus.CHECKED_IN
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Only confirmed or checked-in reservations can be extended.",
    });
  }

  if (data.newCheckOutDate <= reservation.checkOutDate) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "New check-out date must be after the current check-out date.",
    });
  }

  const pricing = await buildReservationPricing({
    roomTypeId: reservation.roomTypeId,
    checkInDate: reservation.checkInDate,
    checkOutDate: data.newCheckOutDate,
    reservationType: reservation.reservationType,
    excludeReservationId: reservation.id,
  });

  return updateReservationTransaction(
    reservation.id,
    {
      guestId: reservation.guestId,
      roomTypeId: reservation.roomTypeId,
      adults: reservation.adults,
      children: reservation.children,
      bookingSource: reservation.bookingSource,
      reservationType: reservation.reservationType,
    },
    pricing,
    updatedByUserId,
  );
}

export async function checkInReservation(
  data: CheckInReservationInput,
  checkedInById: string,
) {
  const reservation = await getReservationById(data.reservationId);

  if (reservation.status !== ReservationStatus.CONFIRMED) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Only confirmed reservations can be checked in.",
    });
  }

  const room = await db.room.findUnique({ where: { id: data.roomId } });
  if (!room) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Room not found." });
  }

  if (room.roomTypeId !== reservation.roomTypeId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Selected room does not match this reservation's room type.",
    });
  }

  const overlapping = await db.reservation.count({
    where: {
      id: { not: reservation.id },
      roomId: data.roomId,
      status: { in: [ReservationStatus.CHECKED_IN] },
    },
  });

  if (overlapping > 0) {
    throw new TRPCError({
      code: "CONFLICT",
      message: "This room is already occupied by another guest.",
    });
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.reservation.update({
      where: { id: reservation.id },
      data: {
        status: ReservationStatus.CHECKED_IN,
        roomId: data.roomId,
        actualCheckInAt: new Date(),
        checkedInById,
      },
    });

    // Folio created at check-in, not at booking — locked decision.
    const folio = await tx.folio.create({
      data: { reservationId: reservation.id },
    });

    if (reservation.reservationType === RateType.HOURLY) {
      const rate = reservation.reservationRates[0];
      if (rate) {
        await tx.charge.create({
          data: {
            folioId: folio.id,
            type: "ROOM",
            description: `Room charge — ${rate.ratePlanName}`,
            quantity: 1,
            unitPrice: rate.bookedRate,
            amount: rate.bookedRate,
            postedById: checkedInById,
          },
        });
      }

      for (const tax of reservation.reservationTaxes) {
        await tx.charge.create({
          data: {
            folioId: folio.id,
            type: ChargeType.TAX,
            description: tax.taxName,
            quantity: 1,
            unitPrice: tax.appliedValue,
            amount: tax.appliedValue,
            postedById: checkedInById,
          },
        });
      }

      for (const promo of reservation.reservationPromotions) {
        await tx.charge.create({
          data: {
            folioId: folio.id,
            type: ChargeType.PROMOTION,
            description: `Promo — ${promo.promotionName}`,
            quantity: 1,
            unitPrice: promo.appliedValue.neg(),
            amount: promo.appliedValue.neg(),
            postedById: checkedInById,
          },
        });
      }

      for (const discount of reservation.reservationDiscounts) {
        await tx.charge.create({
          data: {
            folioId: folio.id,
            type:  ChargeType.DISCOUNT,
            description: `Discount — ${discount.discountName}`,
            quantity: 1,
            unitPrice: discount.appliedValue.neg(),
            amount: discount.appliedValue.neg(),
            postedById: checkedInById,
          },
        });
      }
    }

    const prepayments = await tx.payment.findMany({
      where: { reservationId: reservation.id, status: "PAID", folioId: null },
    });

    if (prepayments.length > 0) {
      const totalPrepaid = prepayments.reduce(
        (sum, p) => sum + Number(p.amount),
        0,
      );
      await tx.charge.create({
        data: {
          folioId: folio.id,
          type: "PREPAYMENT_CREDIT",
          description: "Prepayment applied",
          quantity: 1,
          unitPrice: -totalPrepaid,
          amount: -totalPrepaid,
          postedById: checkedInById,
        },
      });
      await tx.payment.updateMany({
        where: { id: { in: prepayments.map((p) => p.id) } },
        data: { folioId: folio.id },
      });
    }

    await tx.room.update({
      where: { id: data.roomId },
      data: { status: "OCCUPIED" },
    });

    await tx.statusHistory.create({
      data: {
        reservationId: reservation.id,
        fromStatus: ReservationStatus.CONFIRMED,
        toStatus: ReservationStatus.CHECKED_IN,
        changedById: checkedInById,
        reason: "Checked in.",
      },
    });

    return updated;
  });
}

export async function checkOutReservation(
  data: CheckOutReservationInput,
  checkedOutById: string,
) {
  const reservation = await getReservationById(data.reservationId);

  if (reservation.status !== ReservationStatus.CHECKED_IN) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Only checked-in reservations can be checked out.",
    });
  }

  if (!reservation.folio) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "No folio found for this reservation. Cannot check out.",
    });
  }

  const { balance } = calculateFolioBalance(
    reservation.folio.charges,
    reservation.folio.payments,
  );

  if (balance > 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Folio balance of ${balance.toFixed(2)} must be settled before check-out.`,
    });
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.reservation.update({
      where: { id: reservation.id },
      data: {
        status: ReservationStatus.CHECKED_OUT,
        actualCheckOutAt: new Date(),
        checkedOutById,
      },
    });

    await tx.folio.update({
      where: { id: reservation.folio!.id },
      data: { status: "CLOSED", closedAt: new Date() },
    });

    if (reservation.roomId) {
      // DIRTY, not AVAILABLE — housekeeping needs to inspect/clean before
      // the room is sellable again; front desk doesn't get to skip that step.
      await tx.room.update({
        where: { id: reservation.roomId },
        data: { status: "DIRTY" },
      });
    }

    await tx.statusHistory.create({
      data: {
        reservationId: reservation.id,
        fromStatus: ReservationStatus.CHECKED_IN,
        toStatus: ReservationStatus.CHECKED_OUT,
        changedById: checkedOutById,
        reason: "Checked out.",
      },
    });

    return updated;
  });
}

export async function markReservationNoShow(
  data: MarkNoShowInput,
  actingUserId: string,
) {
  const reservation = await getReservationById(data.reservationId);

  if (reservation.status !== ReservationStatus.CONFIRMED) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Only confirmed reservations can be marked as no-show.",
    });
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.reservation.update({
      where: { id: reservation.id },
      data: {
        status: ReservationStatus.NO_SHOW,
        updatedById: actingUserId,
      },
    });

    await tx.statusHistory.create({
      data: {
        reservationId: reservation.id,
        fromStatus: ReservationStatus.CONFIRMED,
        toStatus: ReservationStatus.NO_SHOW,
        changedById: actingUserId,
        reason: "Guest did not arrive.",
      },
    });

    return updated;
  });
}

export async function confirmOnlineReservation(
  data: ConfirmOnlineReservationInput,
  confirmedById: string,
) {
  const reservation = await getReservationById(data.reservationId);

  if (reservation.status !== ReservationStatus.PENDING) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Only pending reservations can be confirmed.",
    });
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.reservation.update({
      where: { id: reservation.id },
      data: {
        status: ReservationStatus.CONFIRMED,
        holdExpiresAt: null, // hold is cleared once staff confirms — no longer eligible for cron release
        updatedById: confirmedById,
      },
    });

    await tx.statusHistory.create({
      data: {
        reservationId: reservation.id,
        fromStatus: ReservationStatus.PENDING,
        toStatus: ReservationStatus.CONFIRMED,
        changedById: confirmedById,
        reason: "Confirmed by staff.",
      },
    });

    return updated;
  });
}

export function buildReservationDates(
  input: BuildReservationDatesInput,
): BuildReservationDatesResult {
  const checkInDate = new Date(input.checkInDate);

  //
  // NIGHTLY
  //
  if (input.reservationType === RateType.NIGHTLY) {
    if (!input.checkOutDate) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Check-out date is required.",
      });
    }

    const checkOutDate = new Date(input.checkOutDate);

    // Apply hotel's standard check-in/out times
    checkInDate.setHours(HOTEL_CHECK_IN_HOUR, 0, 0, 0);
    checkOutDate.setHours(HOTEL_CHECK_OUT_HOUR, 0, 0, 0);

    return {
      checkInDate,
      checkOutDate,
    };
  }

  //
  // HOURLY
  //
  if (!input.durationHours) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Duration is required for hourly reservations.",
    });
  }

  // Preserve the selected time
  const checkOutDate = addHours(checkInDate, input.durationHours);

  return {
    checkInDate,
    checkOutDate,
  };
}

export async function buildReservationPricing(
  data: ReservationPricingRequest,
): Promise<ReservationPricingResult> {
  //
  // 1. Compute reservation dates
  //
  const { checkInDate, checkOutDate } = buildReservationDates({
    reservationType: data.reservationType,
    checkInDate: data.checkInDate,
    checkOutDate: data.checkOutDate,
    durationHours: data.durationHours,
  });

  //
  // 2. Check room availability
  //
  const availableRooms = await getAvailableRooms({
    roomTypeId: data.roomTypeId,
    checkInDate,
    checkOutDate,
    excludeReservationId: data.excludeReservationId,
  });

  if (availableRooms.length === 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "No rooms available for the selected stay.",
    });
  }

  //
  // 3. Resolve reservation rates
  //
  let reservationRates: ReservationRate[];

  if (data.reservationType === RateType.NIGHTLY) {
    reservationRates = await resolveNightlyRates({
      roomTypeId: data.roomTypeId,
      checkInDate,
      checkOutDate,
    });
  } else {
    const ratePlan = await resolveHourlyRate(
      data.roomTypeId,
      checkInDate,
      data.durationHours,
    );

    reservationRates = [
      {
        stayDate: checkInDate,
        ratePlanId: ratePlan.id,
        ratePlanName: ratePlan.name,
        baseRate: ratePlan.rate,
        bookedRate: ratePlan.rate,
      },
    ];
  }

  //
  // 4. Promotions
  //
  const promotions = await getApplicablePromotions({
    bookingDate: new Date(),
    checkInDate,
    checkOutDate,
  });

  //
  // 5. Discounts
  //
  const discounts = await getApplicableDiscounts(
    data.discountId ? [data.discountId] : [],
  );

  //
  // 6. Taxes
  //
  const taxes = await getApplicableTaxes();

  //
  // 7. Calculate totals
  //
  const totals = calculateReservationTotals({
    reservationRates,
    promotions,
    discounts,
    taxes,
  });

  //
  // 8. Return everything needed by create/update transaction
  //
  return {
    checkInDate,
    checkOutDate,
    reservationRates,
    totals,
  };
}

export async function createReservationTransaction(
  data: CreateReservationInput,
  pricing: ReservationPricingResult,
  currentUserId: string,
) {
  return db.$transaction(async (tx) => {
    const initialStatus =
      data.bookingSource === BookingSource.FRONT_DESK
        ? ReservationStatus.CONFIRMED
        : ReservationStatus.PENDING;

    const reservation = await tx.reservation.create({
      data: {
        guestId: data.guestId,
        roomTypeId: data.roomTypeId,
        checkInDate: pricing.checkInDate,
        checkOutDate: pricing.checkOutDate,
        adults: data.adults,
        children: data.children,
        bookingSource: data.bookingSource,
        reservationType: data.reservationType,
        status: initialStatus,
        subtotal: pricing.totals.subtotal,
        discountTotal: pricing.totals.discountTotal,
        taxTotal: pricing.totals.taxTotal,
        totalAmount: pricing.totals.totalAmount,
        createdById: currentUserId,
      },
    });

    await saveReservationPricingSnapshots(tx, reservation.id, pricing);

    await tx.statusHistory.create({
      data: {
        reservationId: reservation.id,
        fromStatus: null,
        toStatus: initialStatus, // was hardcoded PENDING — now matches the reservation's real status
        changedById: currentUserId,
        reason:
          initialStatus === ReservationStatus.CONFIRMED
            ? "Reservation created and confirmed at front desk."
            : "Reservation created — pending confirmation.",
      },
    });

    return reservation;
  });
}

export async function updateReservationTransaction(
  reservationId: string,
  data: ReservationUpdateData,
  pricing: ReservationPricingResult,
  updatedByUserId: string,
) {
  return db.$transaction(async (tx) => {
    //
    // Update Reservation
    //
    const reservation = await tx.reservation.update({
      where: {
        id: reservationId,
      },
      data: {
        guestId: data.guestId,
        roomTypeId: data.roomTypeId,

        checkInDate: pricing.checkInDate,
        checkOutDate: pricing.checkOutDate,

        adults: data.adults,
        children: data.children,

        bookingSource: data.bookingSource,
        reservationType: data.reservationType,

        subtotal: pricing.totals.subtotal,
        discountTotal: pricing.totals.discountTotal,
        taxTotal: pricing.totals.taxTotal,
        totalAmount: pricing.totals.totalAmount,

        updatedById: updatedByUserId,
      },
    });

    //
    // Delete previous snapshots
    //
    await deleteReservationPricingSnapshots(tx, reservationId);

    //
    // Reservation Rates, reservationsPromotions, reservationsDiscounts, reservationsTaxes
    //
    await saveReservationPricingSnapshots(tx, reservation.id, pricing);

    return reservation;
  });
}

export async function saveReservationPricingSnapshots(
  tx: Prisma.TransactionClient,
  reservationId: string,
  pricing: ReservationPricingResult,
) {
  //
  // Reservation Rates
  //
  if (pricing.reservationRates.length > 0) {
    await tx.reservationRate.createMany({
      data: pricing.reservationRates.map((rate) => ({
        reservationId,
        ratePlanId: rate.ratePlanId,
        stayDate: rate.stayDate,
        ratePlanName: rate.ratePlanName,
        baseRate: rate.baseRate,
        bookedRate: rate.bookedRate,
      })),
    });
  }

  //
  // Promotions
  //
  if (pricing.totals.reservationPromotions.length > 0) {
    await tx.reservationPromotion.createMany({
      data: pricing.totals.reservationPromotions.map((promotion) => ({
        reservationId,
        promotionId: promotion.promotionId,
        promotionName: promotion.promotionName,
        appliedValue: promotion.appliedValue,
      })),
    });
  }

  //
  // Discounts
  //
  if (pricing.totals.reservationDiscounts.length > 0) {
    await tx.reservationDiscount.createMany({
      data: pricing.totals.reservationDiscounts.map((discount) => ({
        reservationId,
        discountId: discount.discountId,
        discountName: discount.discountName,
        appliedValue: discount.appliedValue,
      })),
    });
  }

  //
  // Taxes
  //
  if (pricing.totals.reservationTaxes.length > 0) {
    await tx.reservationTax.createMany({
      data: pricing.totals.reservationTaxes.map((tax) => ({
        reservationId,
        taxId: tax.taxId,
        taxName: tax.taxName,
        appliedValue: tax.appliedValue,
      })),
    });
  }
}

export async function deleteReservationPricingSnapshots(
  tx: Prisma.TransactionClient,
  reservationId: string,
) {
  await tx.reservationRate.deleteMany({
    where: { reservationId },
  });

  await tx.reservationPromotion.deleteMany({
    where: { reservationId },
  });

  await tx.reservationDiscount.deleteMany({
    where: { reservationId },
  });

  await tx.reservationTax.deleteMany({
    where: { reservationId },
  });
}

export async function cancelReservationTransaction(
  reservationId: string,
  previousStatus: ReservationStatus,
  reason: string,
  cancelledByUserId: string,
) {
  return db.$transaction(async (tx) => {
    const reservation = await tx.reservation.update({
      where: {
        id: reservationId,
      },
      data: {
        status: ReservationStatus.CANCELLED,
        updatedById: cancelledByUserId,
      },
    });

    await tx.statusHistory.create({
      data: {
        reservationId,
        fromStatus: previousStatus,
        toStatus: ReservationStatus.CANCELLED,
        changedById: cancelledByUserId,
        reason,
      },
    });

    return reservation;
  });
}

export async function getAllReservations(data: GetAllReservationsInput) {
  const { search, status, roomTypeId, dateFrom, dateTo, page, pageSize } = data;

  const where: Prisma.ReservationWhereInput = {
    ...(status && { status }),
    ...(roomTypeId && { roomTypeId }),
    ...(dateFrom || dateTo
      ? {
          checkInDate: {
            ...(dateFrom && { gte: dateFrom }),
            ...(dateTo && { lte: dateTo }),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            {
              guest: {
                firstName: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            },
            {
              guest: {
                lastName: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            },
            {
              room: {
                number: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            },
          ],
        }
      : {}),
  };

  const [reservations, totalCount] = await db.$transaction([
    db.reservation.findMany({
      where,
      include: {
        guest: true,
        roomType: true,
        room: true,
      },

      orderBy: {
        createdAt: "desc",
      },

      skip: (page - 1) * pageSize,
      take: pageSize,
    }),

    db.reservation.count({
      where,
    }),
  ]);

  return {
    reservations,
    totalCount,
    page,
    pageSize,
    totalPages: Math.ceil(totalCount / pageSize),
  };
}

export async function getReservationById(reservationId: string) {
  const reservation = await db.reservation.findUnique({
    where: {
      id: reservationId,
    },
    include: {
      guest: true,
      roomType: true,
      room: true,
      reservationRates: {
        orderBy: {
          stayDate: "asc",
        },
      },

      reservationPromotions: true,
      reservationDiscounts: true,
      reservationTaxes: true,
      payments: {
        orderBy: {
          paidAt: "desc",
        },
      },

      folio: {
        include: {
          charges: {
            orderBy: {
              postedAt: "asc",
            },
          },
          payments: {
            orderBy: {
              paidAt: "desc",
            },
          },
        },
      },

      statusHistory: {
        orderBy: {
          changedAt: "desc",
        },
      },
    },
  });

  if (!reservation) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Reservation not found.",
    });
  }

  return reservation;
}

export async function getOnlineRequestCount() {
  return db.reservation.count({
    where: {
      status: ReservationStatus.PENDING,
      bookingSource: "ONLINE",
      OR: [{ holdExpiresAt: null }, { holdExpiresAt: { gt: new Date() } }],
    },
  });
}

export async function getHourlyOptions(roomTypeId: string, checkInDate: Date) {
  const dayOfWeek = getDayOfWeek(checkInDate);

  const plans = await db.ratePlan.findMany({
    where: {
      roomTypeId,
      rateType: RateType.HOURLY,
      deactivatedAt: null,
      OR: [{ effectiveFrom: null }, { effectiveFrom: { lte: checkInDate } }],
      AND: [
        {
          OR: [{ effectiveTo: null }, { effectiveTo: { gte: checkInDate } }],
        },
      ],
      daysOfWeek: { has: dayOfWeek },
    },
    orderBy: [{ effectiveFrom: "desc" }, { createdAt: "desc" }],
  });

  const byDuration = new Map<number, (typeof plans)[number]>();
  for (const plan of plans) {
    if (plan.durationHours && !byDuration.has(plan.durationHours)) {
      byDuration.set(plan.durationHours, plan);
    }
  }

  return [...byDuration.values()]
    .map((p) => ({
      durationHours: p.durationHours!,
      rate: p.rate,
      ratePlanId: p.id,
    }))
    .sort((a, b) => a.durationHours - b.durationHours);
}

export async function previewReservationPricing(
  data: ReservationPricingRequest,
) {
  return buildReservationPricing(data);
}
