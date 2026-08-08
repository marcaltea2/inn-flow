import { z } from "zod";
import { BookingSource, RateType, ReservationStatus } from "@prisma/client";

const reservationBaseSchema = z.object({
  guestId: z.string().cuid("Invalid guest ID."),
  roomTypeId: z.string().cuid("Invalid room type ID."),
  durationHours: z.coerce.number().int().positive().optional(),
  checkInDate: z.coerce.date({
    invalid_type_error: "Please enter a valid check-in date.",
  }),
  checkOutDate: z.coerce.date().optional(),
  adults: z.coerce.number().int().min(1, "At least 1 adult is required."),
  children: z.coerce.number().int().min(0).default(0),
  bookingSource: z.nativeEnum(BookingSource).default(BookingSource.FRONT_DESK),
  reservationType: z.nativeEnum(RateType).default(RateType.NIGHTLY),
  discountId: z.string().cuid().nullable().default(null),
});

const availabilityRefine = (
  data: {
    checkInDate: Date;
    checkOutDate: Date;
  },
  ctx: z.RefinementCtx,
) => {
  const checkIn = new Date(data.checkInDate);
  const checkOut = new Date(data.checkOutDate);

  if (checkOut <= checkIn) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["checkOutDate"],
      message: "Check-out date must be after check-in date.",
    });
  }
};

const reservationRefine = (
  data: z.infer<typeof reservationBaseSchema>,
  ctx: z.RefinementCtx,
) => {
  //
  // NIGHTLY RESERVATION
  //
  if (data.reservationType === RateType.NIGHTLY) {
    if (!data.checkOutDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["checkOutDate"],
        message: "Check-out date is required.",
      });

      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const checkInDateOnly = new Date(data.checkInDate);
    checkInDateOnly.setHours(0, 0, 0, 0);

    const checkOutDateOnly = new Date(data.checkOutDate);
    checkOutDateOnly.setHours(0, 0, 0, 0);

    // Allow booking today
    if (checkInDateOnly < today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["checkInDate"],
        message: "Check-in date cannot be in the past.",
      });
    }

    if (checkOutDateOnly <= checkInDateOnly) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["checkOutDate"],
        message: "Check-out date must be after check-in date.",
      });
    }

    const nights =
      (checkOutDateOnly.getTime() - checkInDateOnly.getTime()) /
      (1000 * 60 * 60 * 24);

    if (nights > 365) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["checkOutDate"],
        message: "Reservation cannot exceed 365 nights.",
      });
    }

    if (data.durationHours !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["durationHours"],
        message: "Duration is only applicable for hourly reservations.",
      });
    }

    return;
  }

  //
  // HOURLY RESERVATION
  //
  if (data.reservationType === RateType.HOURLY) {
    const now = new Date();

    // Compare actual date & time
    if (data.checkInDate < now) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["checkInDate"],
        message: "Check-in time cannot be in the past.",
      });
    }

    if (data.durationHours === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["durationHours"],
        message: "Please select a duration.",
      });
    }

    if (data.checkOutDate !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["checkOutDate"],
        message:
          "Check-out date is automatically calculated for hourly reservations.",
      });
    }

    if (data.durationHours !== undefined && data.durationHours > 24) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["durationHours"],
        message: "Hourly reservations cannot exceed 24 hours.",
      });
    }
  }
};

export const createReservationSchema =
  reservationBaseSchema.superRefine(reservationRefine);

export const updateReservationSchema = reservationBaseSchema
  .extend({
    reservationId: z.string().cuid("Invalid reservation ID."),
  })
  .superRefine(reservationRefine);

export const extendReservationSchema = z.object({
  reservationId: z.string().cuid("Invalid reservation ID."),
  newCheckOutDate: z.coerce.date({
    invalid_type_error: "Please enter a valid date.",
  }),
});

export const cancelReservationSchema = z.object({
  reservationId: z.string().cuid("Invalid reservation ID."),
  reason: z
    .string()
    .trim()
    .min(1, "A cancellation reason is required.")
    .max(500, "Reason cannot exceed 500 characters."),
});

export const noShowSchema = z.object({
  reservationId: z.string().cuid("Invalid reservation ID."),
});

export const checkInReservationSchema = z.object({
  reservationId: z.string().cuid("Invalid reservation ID."),
  roomId: z.string().cuid("Invalid room ID."),
});

export const checkOutReservationSchema = z.object({
  reservationId: z.string().cuid("Invalid reservation ID."),
});

export const confirmOnlineReservationSchema = z.object({
  reservationId: z.string().cuid("Invalid reservation ID."),
});

export const checkAvailableRoomsSchema = z
  .object({
    roomTypeId: z.string().cuid("Invalid room type ID."),
    checkInDate: z.coerce.date(),
    checkOutDate: z.coerce.date(),
    excludeReservationId: z.string().cuid().optional(),
  })
  .superRefine(availabilityRefine);

export const getAllReservationsSchema = z
  .object({
    search: z.string().trim().optional(),
    status: z.nativeEnum(ReservationStatus).optional(),
    roomTypeId: z.string().cuid().optional(),
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional(),
    view: z.enum(["today", "all"]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
  })
  .optional()
  .default({});

/* ---------- Form Types ---------- */

export type CreateReservationFormInput = z.input<
  typeof createReservationSchema
>;
export type UpdateReservationFormInput = z.input<
  typeof updateReservationSchema
>;
export type ExtendReservationFormInput = z.input<
  typeof extendReservationSchema
>;
export type CancelReservationFormInput = z.input<
  typeof cancelReservationSchema
>;
export type MarkNoShowFormInput = z.input<typeof noShowSchema>;
export type CheckInReservationFormInput = z.input<
  typeof checkInReservationSchema
>;
export type CheckOutReservationFormInput = z.input<
  typeof checkOutReservationSchema
>;
export type CheckAvailabilityFormInput = z.input<
  typeof checkAvailableRoomsSchema
>;

/* ---------- Parsed Types ---------- */

export type CreateReservationInput = z.output<typeof createReservationSchema>;
export type UpdateReservationInput = z.output<typeof updateReservationSchema>;
export type ExtendReservationInput = z.output<typeof extendReservationSchema>;
export type CancelReservationInput = z.output<typeof cancelReservationSchema>;
export type MarkNoShowInput = z.output<typeof noShowSchema>;
export type CheckInReservationInput = z.output<typeof checkInReservationSchema>;
export type CheckOutReservationInput = z.output<
  typeof checkOutReservationSchema
>;
export type CheckAvailabilityInput = z.output<typeof checkAvailableRoomsSchema>;
export type GetAllReservationsInput = z.output<typeof getAllReservationsSchema>;
export type ConfirmOnlineReservationInput = z.output<
  typeof confirmOnlineReservationSchema
>;
