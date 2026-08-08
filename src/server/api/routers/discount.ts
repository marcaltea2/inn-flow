import { createTRPCRouter } from "../trpc";
import { permissionProcedure } from "../rbac";
import {
  createDiscountSchema,
  updateDiscountSchema,
  getAllDiscountsSchema,
  setDiscountActiveSchema,
} from "~/server/validations/discount-validation";
import {
  createDiscount,
  updateDiscount,
  getAllDiscounts,
  getDiscountById,
  setDiscountActive,
  getActiveDiscounts,
} from "~/server/services/discount-service";
import { z } from "zod";

export const discountRouter = createTRPCRouter({
  getAll: permissionProcedure("discount", "manage")
    .input(getAllDiscountsSchema)
    .query(({ input }) => getAllDiscounts(input)),

  getById: permissionProcedure("discount", "manage")
    .input(z.object({ discountId: z.string().cuid() }))
    .query(({ input }) => getDiscountById(input.discountId)),

  create: permissionProcedure("discount", "manage")
    .input(createDiscountSchema)
    .mutation(({ input, ctx }) => createDiscount(input, ctx.session.user.id)),

  update: permissionProcedure("discount", "manage")
    .input(updateDiscountSchema)
    .mutation(({ input, ctx }) => updateDiscount(input, ctx.session.user.id)),

  setActive: permissionProcedure("discount", "manage")
    .input(setDiscountActiveSchema)
    .mutation(({ input, ctx }) =>
      setDiscountActive(input.discountId, input.isActive, ctx.session.user.id),
    ),

  getActive: permissionProcedure("reservation", "manage").query(() =>
    getActiveDiscounts(),
  ),
});
