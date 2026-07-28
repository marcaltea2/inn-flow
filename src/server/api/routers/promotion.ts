import { createTRPCRouter } from "../trpc";
import { permissionProcedure } from "../rbac";
import {
  createPromotionSchema,
  updatePromotionSchema,
  getAllPromotionsSchema,
  setPromotionActiveSchema,
} from "~/server/validations/promotion-validation";
import {
  createPromotion,
  updatePromotion,
  getAllPromotions,
  getPromotionById,
  setPromotionActive,
} from "~/server/services/promotion-service";
import { z } from "zod";

export const promotionRouter = createTRPCRouter({
  getAll: permissionProcedure("promotion", "manage")
    .input(getAllPromotionsSchema)
    .query(({ input }) => getAllPromotions(input)),

  getById: permissionProcedure("promotion", "manage")
    .input(z.object({ promotionId: z.string().cuid() }))
    .query(({ input }) => getPromotionById(input.promotionId)),

  create: permissionProcedure("promotion", "manage")
    .input(createPromotionSchema)
    .mutation(({ input, ctx }) => createPromotion(input, ctx.session.user.id)),

  update: permissionProcedure("promotion", "manage")
    .input(updatePromotionSchema)
    .mutation(({ input, ctx }) => updatePromotion(input, ctx.session.user.id)),

  setActive: permissionProcedure("promotion", "manage")
    .input(setPromotionActiveSchema)
    .mutation(({ input, ctx }) => setPromotionActive(input.promotionId, input.isActive, ctx.session.user.id)),
});