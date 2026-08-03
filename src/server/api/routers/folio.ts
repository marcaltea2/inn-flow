import { createTRPCRouter } from "../trpc";
import { permissionProcedure } from "../rbac";
import {
  postChargeSchema,
  voidChargeSchema,
  recordPaymentSchema,
  recordRefundSchema,
  closeFolioSchema,
  getFolioByReservationSchema,
} from "~/server/validations/folio-validations";
import {
  getFolioByReservationId,
  postCharge,
  voidCharge,
  recordPayment,
  recordRefund,
  closeFolio,
} from "~/server/services/folio-service";

export const folioRouter = createTRPCRouter({
  getByReservationId: permissionProcedure("folio", "manage")
    .input(getFolioByReservationSchema)
    .query(({ input }) => getFolioByReservationId(input)),

  postCharge: permissionProcedure("folio", "manage")
    .input(postChargeSchema)
    .mutation(({ input, ctx }) => postCharge(input, ctx.session.user.id)),

  voidCharge: permissionProcedure("folio", "manage")
    .input(voidChargeSchema)
    .mutation(({ input, ctx }) => voidCharge(input, ctx.session.user.id)),

  recordPayment: permissionProcedure("folio", "manage")
    .input(recordPaymentSchema)
    .mutation(({ input, ctx }) => recordPayment(input, ctx.session.user.id)),

  recordRefund: permissionProcedure("folio", "manage")
    .input(recordRefundSchema)
    .mutation(({ input, ctx }) => recordRefund(input, ctx.session.user.id)),

  close: permissionProcedure("folio", "manage")
    .input(closeFolioSchema)
    .mutation(({ input }) => closeFolio(input)),
});