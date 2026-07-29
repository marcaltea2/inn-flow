import { z } from "zod";
import { ValueType } from "@prisma/client";
import { optionalString } from "./shared";

const discountBaseFields = {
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
  requiresApproval: z.boolean({
    required_error: "requiresApproval is required.",
    invalid_type_error: "requiresApproval must be true or false.",
  }),
};

export const createDiscountSchema = z
  .object(discountBaseFields)

export const updateDiscountSchema = z
  .object({
    discountId: z.string().cuid("Invalid discount ID."),
    ...discountBaseFields,
  })

export const setDiscountActiveSchema = z.object({
  discountId: z.string().cuid("Invalid discount ID."),
  isActive: z.boolean({
    required_error: "isActive is required.",
    invalid_type_error: "isActive must be true or false.",
  }),
});

export const getAllDiscountsSchema = z
  .object({
    search: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
  })
  .optional()
  .default({});

// Form-facing (pre-coercion — what RHF holds while the user is typing)
export type CreateDiscountFormInput = z.input<typeof createDiscountSchema>;
export type UpdateDiscountFormInput = z.input<typeof updateDiscountSchema>;

// Submit-facing (post-coercion — what the tRPC mutation actually receives)
export type CreateDiscountInput = z.output<typeof createDiscountSchema>;
export type UpdateDiscountInput = z.output<typeof updateDiscountSchema>;

export type GetAllDiscountsInput = z.output<typeof getAllDiscountsSchema>;
