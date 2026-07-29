import { createTRPCRouter } from "../trpc";
import { permissionProcedure } from "../rbac";
import {
  createTaxSchema,
  updateTaxSchema,
  getAllTaxesSchema,
  setTaxActiveSchema,
} from "~/server/validations/tax-validation";
import {
  createTax,
  updateTax,
  getAllTaxes,
  getTaxById,
  setTaxActive,
} from "~/server/services/tax-service";
import { z } from "zod";

export const taxRouter = createTRPCRouter({
  getAll: permissionProcedure("tax", "manage")
    .input(getAllTaxesSchema)
    .query(({ input }) => getAllTaxes(input)),

  getById: permissionProcedure("tax", "manage")
    .input(z.object({ taxId: z.string().cuid() }))
    .query(({ input }) => getTaxById(input.taxId)),

  create: permissionProcedure("tax", "manage")
    .input(createTaxSchema)
    .mutation(({ input, ctx }) => createTax(input, ctx.session.user.id)),

  update: permissionProcedure("tax", "manage")
    .input(updateTaxSchema)
    .mutation(({ input, ctx }) => updateTax(input, ctx.session.user.id)),

  setActive: permissionProcedure("tax", "manage")
    .input(setTaxActiveSchema)
    .mutation(({ input, ctx }) => setTaxActive(input.taxId, input.isActive, ctx.session.user.id)),
});