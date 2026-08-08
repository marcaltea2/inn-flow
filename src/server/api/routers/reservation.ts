import { createTRPCRouter } from "../trpc";
import { permissionProcedure } from "../rbac";
import {
  createReservationSchema,
  updateReservationSchema,
  extendReservationSchema,
  cancelReservationSchema,
  getAllReservationsSchema,
  checkOutReservationSchema,
  checkInReservationSchema,
  noShowSchema,
  confirmOnlineReservationSchema,
} from "~/server/validations/reservation-validation";
import {
  createReservation,
  updateReservation,
  extendReservation,
  cancelReservation,
  getAllReservations,
  getReservationById,
  checkInReservation,
  checkOutReservation,
  markReservationNoShow,
  confirmOnlineReservation,
  getOnlineRequestCount,
  getHourlyOptions,
  previewReservationPricing,
} from "~/server/services/reservation-service";
import { z } from "zod";
import { RateType } from "@prisma/client";

export const reservationRouter = createTRPCRouter({
  getAll: permissionProcedure("reservation", "manage")
    .input(getAllReservationsSchema)
    .query(({ input }) => getAllReservations(input)),

  getById: permissionProcedure("reservation", "manage")
    .input(z.object({ reservationId: z.string().cuid() }))
    .query(({ input }) => getReservationById(input.reservationId)),

  getOnlineRequestCount: permissionProcedure("reservation", "view").query(() =>
    getOnlineRequestCount(),
  ),

  create: permissionProcedure("reservation", "manage")
    .input(createReservationSchema)
    .mutation(({ input, ctx }) =>
      createReservation(input, ctx.session.user.id),
    ),

  update: permissionProcedure("reservation", "manage")
    .input(updateReservationSchema)
    .mutation(({ input, ctx }) =>
      updateReservation(input, ctx.session.user.id),
    ),

  cancel: permissionProcedure("reservation", "manage")
    .input(cancelReservationSchema)
    .mutation(({ input, ctx }) =>
      cancelReservation(input, ctx.session.user.id),
    ),

  extend: permissionProcedure("reservation", "manage")
    .input(extendReservationSchema)
    .mutation(({ input, ctx }) =>
      extendReservation(input, ctx.session.user.id),
    ),

  checkIn: permissionProcedure("reservation", "manage")
    .input(checkInReservationSchema)
    .mutation(({ input, ctx }) =>
      checkInReservation(input, ctx.session.user.id),
    ),

  checkOut: permissionProcedure("reservation", "manage")
    .input(checkOutReservationSchema)
    .mutation(({ input, ctx }) =>
      checkOutReservation(input, ctx.session.user.id),
    ),

  noShow: permissionProcedure("reservation", "manage")
    .input(noShowSchema)
    .mutation(({ input, ctx }) =>
      markReservationNoShow(input, ctx.session.user.id),
    ),

  confirmOnline: permissionProcedure("reservation", "manage")
    .input(confirmOnlineReservationSchema)
    .mutation(({ input, ctx }) =>
      confirmOnlineReservation(input, ctx.session.user.id),
    ),

  getHourlyOptions: permissionProcedure("ratePlan", "manage")
    .input(
      z.object({ roomTypeId: z.string().cuid(), checkInDate: z.coerce.date() }),
    )
    .query(({ input }) =>
      getHourlyOptions(input.roomTypeId, input.checkInDate),
    ),

  previewPricing: permissionProcedure("reservation", "manage")
    .input(
      z.object({
        roomTypeId: z.string().cuid(),
        reservationType: z.nativeEnum(RateType).default(RateType.NIGHTLY),
        durationHours: z.coerce.number().int().positive().optional(),
        checkInDate: z.coerce.date(),
        checkOutDate: z.coerce.date().optional(),
        discountId: z.string().cuid().nullable().default(null), // was discountIds: z.array(...)
      }),
    )
    .query(({ input }) => previewReservationPricing(input)),
});
