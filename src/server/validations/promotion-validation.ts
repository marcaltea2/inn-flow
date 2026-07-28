import { z } from "zod";
import { ValueType } from "@prisma/client";
import { optionalString } from "./shared";

const promotionBaseFields = {
  name: z
    .string()
    .min(1, "Name must be at least 1 character.")
    .max(100, "Name cannot exceed 100 characters."),
  code: optionalString(z.string().max(50, "Code cannot exceed 50 characters.")),
  valueType: z.nativeEnum(ValueType, {
    errorMap: () => ({ message: "Please select a valid value type." }),
  }),
  value: z.coerce
    .number({ invalid_type_error: "Value must be a number." })
    .positive("Value must be greater than 0."),
  maxUses: z.preprocess(
    (val) => (val === "" || val === null ? undefined : val),
    z.coerce
      .number({ invalid_type_error: "Max uses must be a number." })
      .int("Max uses must be a whole number.")
      .positive("Max uses must be greater than 0.")
      .optional(),
  ),
  bookingStart: z.string().optional(),
  bookingEnd: z.string().optional(),
  stayStart: z.string().optional(),
  stayEnd: z.string().optional(),
};

function validatePromotionShape(
  data: {
    bookingStart?: string;
    bookingEnd?: string;
    stayStart?: string;
    stayEnd?: string;
  },
  ctx: z.RefinementCtx,
) {
  if (
    data.bookingStart &&
    data.bookingEnd &&
    data.bookingEnd <= data.bookingStart
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Booking end date must be after book start date.",
      path: ["bookingEnd"],
    });
  }

  if (data.stayStart && data.stayEnd && data.stayEnd <= data.stayStart) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Stay end date must be after stay start date.",
      path: ["stayEnd"],
    });
  }
}

export const createPromotionSchema = z
  .object(promotionBaseFields)
  .superRefine(validatePromotionShape);

export const updatePromotionSchema = z
  .object({
    promotionId: z.string().cuid("Invalid promotion ID."),
    ...promotionBaseFields,
  })
  .superRefine(validatePromotionShape);

export const setPromotionActiveSchema = z.object({
  promotionId: z.string().cuid("Invalid promotion ID."),
  isActive: z.boolean({
    required_error: "isActive is required.",
    invalid_type_error: "isActive must be true or false.",
  }),
});

export const getAllPromotionsSchema = z
  .object({
    search: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
  })
  .optional()
  .default({});

// Form-facing (pre-coercion — what RHF holds while the user is typing)
export type CreatePromotionFormInput = z.input<typeof createPromotionSchema>;
export type UpdatePromotionFormInput = z.input<typeof updatePromotionSchema>;

// Submit-facing (post-coercion — what the tRPC mutation actually receives)
export type CreatePromotionInput = z.output<typeof createPromotionSchema>;
export type UpdatePromotionInput = z.output<typeof updatePromotionSchema>;

export type GetAllPromotionsInput = z.output<typeof getAllPromotionsSchema>;
