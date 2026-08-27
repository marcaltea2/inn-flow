import { createTRPCRouter } from "../trpc";
import { permissionProcedure } from "../rbac";
import { runNightAuditSchema } from "~/server/validations/charge-validation";
import { runNightAudit } from "~/server/services/charge-service";

export const chargeRouter = createTRPCRouter({
  runNightAudit: permissionProcedure("reservation", "manage")
    .input(runNightAuditSchema)
    .mutation(({ input, ctx }) =>
      runNightAudit(input.auditDate, ctx.session.user.id),
    ),
});
