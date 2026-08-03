import { db } from "~/server/db";
import type { Prisma } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { PaymentStatus } from "@prisma/client";
import type {
  PostChargeInput,
  VoidChargeInput,
  RecordPaymentInput,
  RecordRefundInput,
  CloseFolioInput,
  GetFolioByReservationInput,
} from "../validations/folio-validations";

export async function getFolioByReservationId(data: GetFolioByReservationInput) {
  const folio = await db.folio.findUnique({
    where: { reservationId: data.reservationId },
    include: {
      charges: { orderBy: { postedAt: "asc" } },
      payments: { orderBy: { paidAt: "desc" } },
    },
  });

  if (!folio) {
    throw new TRPCError({ code: "NOT_FOUND", message: "No folio found for this reservation." });
  }

  return folio;
}

export function calculateFolioBalance(charges: { amount: unknown }[], payments: { amount: unknown; type: string; status: string }[]) {
  const chargesTotal = charges.reduce((sum, c) => sum + Number(c.amount), 0);
  const paymentsTotal = payments
    .filter((p) => p.status === "PAID" && p.type === "PAYMENT")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const refundsTotal = payments
    .filter((p) => p.status === "PAID" && p.type === "REFUND")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  return {
    chargesTotal,
    paymentsTotal,
    refundsTotal,
    balance: chargesTotal - paymentsTotal + refundsTotal,
  };
}

function derivePaymentStatus(paymentsTotal: number, refundsTotal: number, balance: number): PaymentStatus {
  if (paymentsTotal === 0) return PaymentStatus.UNPAID;
  if (refundsTotal >= paymentsTotal) return PaymentStatus.REFUNDED;
  if (balance <= 0) return PaymentStatus.PAID;
  
  return PaymentStatus.PARTIALLY_PAID;
}

async function syncReservationPaymentStatus(folioId: string, reservationId: string, tx: Prisma.TransactionClient,) {
  const folio = await tx.folio.findUniqueOrThrow({
    where: { id: folioId },
    include: { charges: true, payments: true },
  });
  const { paymentsTotal, refundsTotal, balance } = calculateFolioBalance(folio.charges, folio.payments);
  const paymentStatus = derivePaymentStatus(paymentsTotal, refundsTotal, balance);

  await tx.reservation.update({
    where: { id: reservationId },
    data: { paymentStatus },
  });

  return { balance, paymentStatus };
}

export async function postCharge(data: PostChargeInput, postedById: string) {
  const folio = await db.folio.findUnique({
    where: { id: data.folioId },
    include: { reservation: { select: { id: true } } },
  });
  if (!folio) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Folio not found." });
  }
  if (folio.status === "CLOSED") {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Cannot post a charge to a closed folio." });
  }

  const amount = data.quantity * data.unitPrice;

  return db.$transaction(async (tx) => {
    const charge = await tx.charge.create({
      data: {
        folioId: data.folioId,
        type: data.type,
        description: data.description,
        quantity: data.quantity,
        unitPrice: data.unitPrice,
        amount,
        postedById,
      },
    });

    await syncReservationPaymentStatus(data.folioId, folio.reservation.id, tx);

    return charge;
  });
}

export async function voidCharge(data: VoidChargeInput, voidedById: string) {
  const charge = await db.charge.findUnique({
    where: { id: data.chargeId },
    include: { folio: { include: { reservation: { select: { id: true } } } } },
  });
  if (!charge) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Charge not found." });
  }
  if (charge.folio.status === "CLOSED") {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Cannot void a charge on a closed folio." });
  }

  return db.$transaction(async (tx) => {
    const reversal = await tx.charge.create({
      data: {
        folioId: charge.folioId,
        type: charge.type,
        description: `Void: ${charge.description} — ${data.reason}`,
        quantity: charge.quantity,
        unitPrice: Number(charge.unitPrice) * -1,
        amount: Number(charge.amount) * -1,
        postedById: voidedById,
      },
    });

    await syncReservationPaymentStatus(charge.folioId, charge.folio.reservation.id, tx);

    return reversal;
  });
}

export async function recordPayment(data: RecordPaymentInput, receivedById: string) {
  const folioId = data.folioId;
  let reservationId = data.reservationId;

  // Payment can be linked by folio (post-check-in) or reservation
  // (prepayment before a folio exists) — resolve whichever wasn't given.
  if (folioId && !reservationId) {
    const folio = await db.folio.findUnique({ where: { id: folioId }, select: { reservationId: true } });
    if (!folio) throw new TRPCError({ code: "NOT_FOUND", message: "Folio not found." });
    reservationId = folio.reservationId;
  }
  if (folioId) {
    const folio = await db.folio.findUnique({ where: { id: folioId }, select: { status: true } });
    if (folio?.status === "CLOSED") {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Cannot record a payment against a closed folio." });
    }
  }

  return db.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        folioId,
        reservationId,
        amount: data.amount,
        method: data.method,
        paymentProvider: data.paymentProvider,
        providerTransactionId: data.providerTransactionId,
        referenceNumber: data.referenceNumber,
        remarks: data.remarks,
        type: "PAYMENT",
        status: "PAID",
        receivedById,
      },
    });

    if (folioId && reservationId) {
      await syncReservationPaymentStatus(folioId, reservationId, tx);
    }

    return payment;
  });
}

export async function recordRefund(data: RecordRefundInput, receivedById: string) {
  const folio = await db.folio.findUnique({
    where: { id: data.folioId },
    include: { payments: true, reservation: { select: { id: true } } },
  });
  if (!folio) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Folio not found." });
  }

  const paymentsTotal = folio.payments
    .filter((p) => p.status === "PAID" && p.type === "PAYMENT")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const refundsTotal = folio.payments
    .filter((p) => p.status === "PAID" && p.type === "REFUND")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const refundable = paymentsTotal - refundsTotal;

  if (data.amount > refundable) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Cannot refund more than ${refundable.toFixed(2)} — the amount already paid.`,
    });
  }

  return db.$transaction(async (tx) => {
    const refund = await tx.payment.create({
      data: {
        folioId: data.folioId,
        reservationId: folio.reservation.id,
        amount: data.amount,
        method: data.method,
        providerRefundId: data.providerRefundId,
        referenceNumber: data.referenceNumber,
        remarks: data.remarks,
        type: "REFUND",
        status: "PAID",
        receivedById,
      },
    });

    await syncReservationPaymentStatus(data.folioId, folio.reservation.id, tx);

    return refund;
  });
}

export async function closeFolio(data: CloseFolioInput) {
  const folio = await db.folio.findUnique({
    where: { id: data.folioId },
    include: { charges: true, payments: true },
  });
  if (!folio) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Folio not found." });
  }
  if (folio.status === "CLOSED") {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Folio is already closed." });
  }

  const { balance } = calculateFolioBalance(folio.charges, folio.payments);
  if (balance > 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Folio balance of ${balance.toFixed(2)} must be settled before closing.`,
    });
  }

  return db.folio.update({
    where: { id: data.folioId },
    data: { status: "CLOSED", closedAt: new Date() },
  });
}