import { z } from "zod";
import { DayOfWeek, RateType } from "@prisma/client";

const ratePlanBaseFields = {
  roomTypeId: z.string().cuid("Invalid room type ID."),
  name: z
    .string()
    .min(1, "Name must be at least 1 character.")
    .max(100, "Name cannot exceed 100 characters."),
  rateType: z.nativeEnum(RateType, {
    errorMap: () => ({ message: "Please select a valid rate type." }),
  }),
  rate: z.coerce
    .number({ invalid_type_error: "Rate must be a number." })
    .positive("Rate must be greater than 0."),
  excessHourRate: z.coerce
    .number({ invalid_type_error: "Excess hour rate must be a number." })
    .positive("Excess hour rate must be greater than 0.")
    .optional(),
  durationHours: z.coerce
    .number({ invalid_type_error: "Duration must be a number." })
    .int("Duration must be a whole number.")
    .positive("Duration must be greater than 0.")
    .optional(),
  daysOfWeek: z
    .array(z.nativeEnum(DayOfWeek))
    .min(1, "Select at least one day this rate plan applies to."),
  // removed .default([]) — contradicted min(1); this field is required, not defaultable
  effectiveFrom: z.string().optional(),
  effectiveTo: z.string().optional(),
};

function validateRatePlanShape(
  data: {
    rateType: RateType;
    durationHours?: number;
    excessHourRate?: number;
    effectiveFrom?: string;
    effectiveTo?: string;
  },
  ctx: z.RefinementCtx,
) {
  if (data.rateType === RateType.HOURLY) {
    if (!data.durationHours) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Duration (in hours) is required for hourly rate plans.",
        path: ["durationHours"],
      });
    }
    if (!data.excessHourRate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Excess hour rate is required for hourly rate plans.",
        path: ["excessHourRate"],
      });
    }
  }

  if (
    data.effectiveFrom &&
    data.effectiveTo &&
    data.effectiveTo <= data.effectiveFrom
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Effective-to date must be after effective-from date.",
      path: ["effectiveTo"],
    });
  }
}

export const createRatePlanSchema = z
  .object(ratePlanBaseFields)
  .superRefine(validateRatePlanShape);

export const updateRatePlanSchema = z
  .object({
    ratePlanId: z.string().cuid("Invalid rate plan ID."),
    ...ratePlanBaseFields,
  })
  .superRefine(validateRatePlanShape);

export const setRatePlanActiveSchema = z.object({
  ratePlanId: z.string().cuid("Invalid rate plan ID."),
  isActive: z.boolean({
    required_error: "isActive is required.",
    invalid_type_error: "isActive must be true or false.",
  }),
});

export const getAllRatePlansSchema = z
  .object({
    roomTypeId: z.string().cuid("Invalid room type ID.").optional(),
    search: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
  })
  .optional()
  .default({});

// Form-facing (pre-coercion — what RHF holds while the user is typing)
export type CreateRatePlanFormInput = z.input<typeof createRatePlanSchema>;
export type UpdateRatePlanFormInput = z.input<typeof updateRatePlanSchema>;

// Submit-facing (post-coercion — what the tRPC mutation actually receives)
export type CreateRatePlanInput = z.output<typeof createRatePlanSchema>;
export type UpdateRatePlanInput = z.output<typeof updateRatePlanSchema>;

export type GetAllRatePlansInput = z.output<typeof getAllRatePlansSchema>;
