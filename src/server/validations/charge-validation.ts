import { z } from "zod"

export const runNightAuditSchema = z.object({
  auditDate: z.coerce.date().default(() => new Date()),
});