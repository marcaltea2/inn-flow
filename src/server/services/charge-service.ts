import { db } from "~/server/db";
import { ReservationStatus } from "@prisma/client";
import { RateType } from "@prisma/client";

export interface NightAuditResult {
  reservationId: string;
  posted: boolean;
  reason?: string;
}

export async function runNightAudit(
  auditDate: Date,
  actingUserId: string,
): Promise<NightAuditResult[]> {
  const dayStart = new Date(auditDate);
  dayStart.setHours(0, 0, 0, 0);

  const occupied = await db.reservation.findMany({
    where: {
      status: ReservationStatus.CHECKED_IN,
      reservationType: RateType.NIGHTLY,
      checkInDate: { lte: dayStart },
      folio: { isNot: null },
    },
    include: {
      folio: { include: { charges: true } },
      reservationRates: true,
    },
  });

  const results: NightAuditResult[] = [];
  const nightKey = dayStart.toISOString().slice(0, 10);

  for (const reservation of occupied) {
    const rateForThisNight = reservation.reservationRates.find(
      (r) => new Date(r.stayDate).toISOString().slice(0, 10) === nightKey,
    );

    if (!rateForThisNight) {
      results.push({
        reservationId: reservation.id,
        posted: false,
        reason: "No rate priced for this date — outside booked stay range.",
      });
      continue;
    }

    const alreadyPosted = reservation.folio!.charges.some(
      (c) => c.type === "ROOM" && c.description.includes(nightKey),
    );

    if (alreadyPosted) {
      results.push({ reservationId: reservation.id, posted: false, reason: "Already posted." });
      continue;
    }

    await db.charge.create({
      data: {
        folioId: reservation.folio!.id,
        type: "ROOM",
        description: `Room charge — ${rateForThisNight.ratePlanName} — ${nightKey}`,
        quantity: 1,
        unitPrice: rateForThisNight.bookedRate,
        amount: rateForThisNight.bookedRate,
        postedById: actingUserId,
      },
    });

    results.push({ reservationId: reservation.id, posted: true });
  }

  return results;
}

