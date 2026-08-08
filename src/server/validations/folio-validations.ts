import { z } from "zod";
import { ChargeType, PaymentMethod, PaymentProvider } from "@prisma/client";

export const postChargeSchema = z.object({
  folioId: z.string().cuid("Invalid folio ID."),
  type: z.nativeEnum(ChargeType),
  description: z.string().trim().min(1, "Description is required.").max(200),
  quantity: z.coerce.number().positive("Quantity must be greater than zero.").default(1),
  unitPrice: z.coerce.number(), // signed — negative for credits (e.g. PREPAYMENT_CREDIT)
});

export const voidChargeSchema = z.object({
  chargeId: z.string().cuid("Invalid charge ID."),
  reason: z.string().trim().min(1, "A reason is required.").max(500),
});

export const recordPaymentSchema = z
  .object({
    folioId: z.string().cuid().optional(),
    reservationId: z.string().cuid().optional(),
    amount: z.coerce.number().positive("Amount must be greater than zero."),
    method: z.nativeEnum(PaymentMethod),
    paymentProvider: z.nativeEnum(PaymentProvider).optional(),
    providerTransactionId: z.string().trim().optional(),
    referenceNumber: z.string().trim().max(100).optional(),
    remarks: z.string().trim().max(500).optional(),
  })
  .refine((d) => d.folioId ?? d.reservationId, {
    message: "Either a folio or reservation must be specified.",
    path: ["folioId"],
  });

export const recordRefundSchema = z.object({
  folioId: z.string().cuid("Invalid folio ID."),
  amount: z.coerce.number().positive("Amount must be greater than zero."),
  method: z.nativeEnum(PaymentMethod),
  providerRefundId: z.string().trim().optional(),
  referenceNumber: z.string().trim().max(100).optional(),
  remarks: z.string().trim().min(1, "A reason for the refund is required.").max(500),
});

export const closeFolioSchema = z.object({
  folioId: z.string().cuid("Invalid folio ID."),
});

export const getFolioByReservationSchema = z.object({
  reservationId: z.string().cuid("Invalid reservation ID."),
});

/* ---------- Form Types ---------- */
export type PostChargeFormInput = z.input<typeof postChargeSchema>;
export type VoidChargeFormInput = z.input<typeof voidChargeSchema>;
export type RecordPaymentFormInput = z.input<typeof recordPaymentSchema>;
export type RecordRefundFormInput = z.input<typeof recordRefundSchema>;
export type CloseFolioFormInput = z.input<typeof closeFolioSchema>;
export type GetFolioByReservationFormInput = z.input<typeof getFolioByReservationSchema>;

/* ---------- Parsed Types ---------- */
export type PostChargeInput = z.output<typeof postChargeSchema>;
export type VoidChargeInput = z.output<typeof voidChargeSchema>;
export type RecordPaymentInput = z.output<typeof recordPaymentSchema>;
export type RecordRefundInput = z.output<typeof recordRefundSchema>;
export type CloseFolioInput = z.output<typeof closeFolioSchema>;
export type GetFolioByReservationInput = z.output<typeof getFolioByReservationSchema>;