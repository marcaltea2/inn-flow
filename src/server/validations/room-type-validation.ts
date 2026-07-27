import { z } from "zod";
import { BedType } from "@prisma/client";
import { optionalString } from "./shared";

const bedConfigSchema = z.object({
  bedType: z.nativeEnum(BedType, {
    errorMap: () => ({ message: "Please select a valid bed type." }),
  }),
  quantity: z.coerce
    .number({ invalid_type_error: "Quantity must be a number." })
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be at least 1.")
    .max(10, "Quantity cannot exceed 10."),
});

const roomTypeBaseFields = {
  name: z
    .string()
    .min(1, "Name must be at least 1 character.")
    .max(100, "Name cannot exceed 100 characters."),
  description: optionalString(
    z.string().max(500, "Description cannot exceed 500 characters."),
  ),
  maxAdults: z.coerce
    .number({ invalid_type_error: "Max adults must be a number." })
    .int("Max adults must be a whole number.")
    .min(1, "Max adults must be at least 1.")
    .max(20, "Max adults cannot exceed 20."),
  maxChildren: z.coerce
    .number({ invalid_type_error: "Max children must be a number." })
    .int("Max children must be a whole number.")
    .min(0, "Max children cannot be negative.")
    .max(20, "Max children cannot exceed 20.")
    .default(0),
  bedConfiguration: z
    .array(bedConfigSchema)
    .min(1, "Add at least one bed configuration."),
  amenityIds: z.array(z.string().cuid("Invalid amenity ID.")).optional(),
};

export const createRoomTypeSchema = z.object(roomTypeBaseFields);

export const updateRoomTypeSchema = z.object({
  roomTypeId: z.string().cuid("Invalid room type ID."),
  ...roomTypeBaseFields,
});

export const setRoomTypeActiveSchema = z.object({
  roomTypeId: z.string().cuid("Invalid room type ID."),
  isActive: z.boolean({
    required_error: "isActive is required.",
    invalid_type_error: "isActive must be a boolean.",
  }),
});

export const getAllRoomTypesSchema = z
  .object({
    search: z.string().trim().optional(),
    page: z.coerce
      .number({ invalid_type_error: "Page must be a number." })
      .int("Page must be a whole number.")
      .min(1, "Page must be at least 1.")
      .default(1),
    pageSize: z.coerce
      .number({ invalid_type_error: "Page size must be a number." })
      .int("Page size must be a whole number.")
      .min(1, "Page size must be at least 1.")
      .max(100, "Page size cannot exceed 100.")
      .default(10),
  })
  .optional()
  .default({});

// Form-facing types (pre-coercion — what RHF holds while the user is typing)
export type CreateRoomTypeFormInput = z.input<typeof createRoomTypeSchema>;
export type UpdateRoomTypeFormInput = z.input<typeof updateRoomTypeSchema>;

// Submit-facing types (post-coercion — what the tRPC mutation actually receives)
export type CreateRoomTypeInput = z.output<typeof createRoomTypeSchema>;
export type UpdateRoomTypeInput = z.output<typeof updateRoomTypeSchema>;

export type GetAllRoomTypesInput = z.infer<typeof getAllRoomTypesSchema>;