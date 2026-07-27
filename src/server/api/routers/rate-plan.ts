import { createTRPCRouter } from "../trpc";
import { permissionProcedure } from "../rbac";
import {
  createRatePlanSchema,
  updateRatePlanSchema,
  getAllRatePlansSchema,
  setRatePlanActiveSchema,
} from "~/server/validations/rate-plan-validation";
import {
  createRatePlan,
  updateRatePlan,
  getAllRatePlans,
  getRatePlanById,
  setRatePlanActive,
} from "~/server/services/rate-plan-service";
import { z } from "zod";

export const ratePlanRouter = createTRPCRouter({
  getAll: permissionProcedure("ratePlan", "manage")
    .input(getAllRatePlansSchema)
    .query(({ input }) => getAllRatePlans(input)),

  getById: permissionProcedure("ratePlan", "manage")
    .input(z.object({ ratePlanId: z.string().cuid() }))
    .query(({ input }) => getRatePlanById(input.ratePlanId)),

  create: permissionProcedure("ratePlan", "manage")
    .input(createRatePlanSchema)
    .mutation(({ input, ctx }) => createRatePlan(input, ctx.session.user.id)),

  update: permissionProcedure("ratePlan", "manage")
    .input(updateRatePlanSchema)
    .mutation(({ input, ctx }) => updateRatePlan(input, ctx.session.user.id)),

  setActive: permissionProcedure("ratePlan", "manage")
    .input(setRatePlanActiveSchema)
    .mutation(({ input, ctx }) => setRatePlanActive(input.ratePlanId, input.isActive, ctx.session.user.id)),
});
