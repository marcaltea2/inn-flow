import { z } from "zod";
import { ValueType } from "@prisma/client";
import { optionalString } from "./shared";

const taxBaseFields = {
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
};

export const createTaxSchema = z
  .object(taxBaseFields)

export const updateTaxSchema = z
  .object({
    taxId: z.string().cuid("Invalid tax ID."),
    ...taxBaseFields,
  })

export const setTaxActiveSchema = z.object({
  taxId: z.string().cuid("Invalid tax ID."),
  isActive: z.boolean({
    required_error: "isActive is required.",
    invalid_type_error: "isActive must be true or false.",
  }),
});

export const getAllTaxesSchema = z
  .object({
    search: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
  })
  .optional()
  .default({});

// Form-facing (pre-coercion — what RHF holds while the user is typing)
export type CreateTaxFormInput = z.input<typeof createTaxSchema>;
export type UpdateTaxFormInput = z.input<typeof updateTaxSchema>;

// Submit-facing (post-coercion — what the tRPC mutation actually receives)
export type CreateTaxInput = z.output<typeof createTaxSchema>;
export type UpdateTaxInput = z.output<typeof updateTaxSchema>;

export type GetAllTaxesInput = z.output<typeof getAllTaxesSchema>;
