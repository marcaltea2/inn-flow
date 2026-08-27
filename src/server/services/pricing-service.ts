import { db } from "~/server/db";
import { getDayOfWeek } from "~/lib/get-day-of-week";
import type {
  ResolveNightlyRatesInput,
  ReservationRate,
  FindApplicableRatePlanInput,
  GetApplicablePromotionsInput,
} from "../types/reservation-types";

export async function resolveNightlyRates(
  input: ResolveNightlyRatesInput,
): Promise<ReservationRate[]> {
  const nights: ReservationRate[] = [];

  const current = new Date(input.checkInDate);

  while (current < input.checkOutDate) {
    const ratePlan = await getApplicableRatePlan({
      roomTypeId: input.roomTypeId,
      stayDate: current,
      type: "NIGHTLY",
    });

    nights.push({
      stayDate: new Date(current),
      ratePlanId: ratePlan.id,
      ratePlanName: ratePlan.name,
      baseRate: ratePlan.rate,
      bookedRate: ratePlan.rate, // later promotions can modify this
    });

    current.setDate(current.getDate() + 1);
  }

  return nights;
}

export async function resolveHourlyRate(
  roomTypeId: string,
  stayDate: Date,
  durationHours?: number,
) {
  return getApplicableRatePlan({
    roomTypeId,
    stayDate,
    type: "HOURLY",
    durationHours,
  });
}

export async function getApplicableRatePlan(
  input: FindApplicableRatePlanInput,
) {
  const dayOfWeek = getDayOfWeek(input.stayDate);

  const ratePlan = await db.ratePlan.findFirst({
    where: {
      roomTypeId: input.roomTypeId,
      rateType: input.type,
      deactivatedAt: null,

      OR: [
        { effectiveFrom: null },
        { effectiveFrom: { lte: input.stayDate } },
      ],

      AND: [
        {
          OR: [
            { effectiveTo: null },
            { effectiveTo: { gte: input.stayDate } },
          ],
        },
      ],

      daysOfWeek: { has: dayOfWeek },


      durationHours: input.type === "HOURLY" ? input.durationHours : undefined,
    },

    orderBy: [
      { effectiveFrom: "desc" },
      { createdAt: "desc" },
    ],
  });

  if (!ratePlan) {
    throw new Error(
      input.type === "HOURLY"
        ? `No ${input.durationHours}-hour rate plan found for ${input.stayDate.toDateString()}.`
        : `No applicable rate plan found for ${input.stayDate.toDateString()}.`,
    );
  }

  return ratePlan;
}

export async function getApplicablePromotions(
  input: GetApplicablePromotionsInput,
) {
  return db.promotion.findMany({
    where: {
      deactivatedAt: null,

      AND: [
        {
          OR: [
            { bookingStart: null },
            { bookingStart: { lte: input.bookingDate } },
          ],
        },
        {
          OR: [
            { bookingEnd: null },
            { bookingEnd: { gte: input.bookingDate } },
          ],
        },
        {
          OR: [{ stayStart: null }, { stayStart: { lte: input.checkInDate } }],
        },
        {
          OR: [{ stayEnd: null }, { stayEnd: { gte: input.checkOutDate } }],
        },
      ],
    },
    orderBy: {
      createdAt: "asc",
    },
  });
}

export async function getApplicableDiscounts(discountIds: string[]) {
  if (discountIds.length === 0) {
    return [];
  }

  return db.discount.findMany({
    where: {
      id: {
        in: discountIds,
      },
      deactivatedAt: null,
    },
    orderBy: {
      createdAt: "asc",
    },
  });
}

export async function getApplicableTaxes() {
  return db.tax.findMany({
    where: {
      deactivatedAt: null,
    },
    orderBy: {
      createdAt: "asc",
    },
  });
}
