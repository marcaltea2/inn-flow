import { ReservationStatus } from "@prisma/client";
import { db } from "~/server/db";
import type { CheckAvailabilityInput } from "../validations/reservation-validation";

const BLOCKING_STATUSES: ReservationStatus[] = [
  ReservationStatus.PENDING,
  ReservationStatus.CONFIRMED,
  ReservationStatus.CHECKED_IN,
];

async function findEligibleRooms(
  input: CheckAvailabilityInput,
  options: { limit?: number } = {},
) {
  const { roomTypeId, checkInDate, checkOutDate, excludeReservationId } = input;

  const rooms = await db.room.findMany({
    where: {
      roomTypeId,
      isActive: true,
      deactivatedAt: null,
      status: "AVAILABLE",
    },
    orderBy: [{ floor: "asc" }, { number: "asc" }],
  }); 

  if (rooms.length === 0) return [];
  const overlappingCount = await db.reservation.count({
    where: {
      roomTypeId,
      id: excludeReservationId ? { not: excludeReservationId } : undefined,
      status: { in: BLOCKING_STATUSES },
      checkInDate: { lt: checkOutDate },
      checkOutDate: { gt: checkInDate },
    },
  });

  const availableSlots = rooms.length - overlappingCount;
  if (availableSlots <= 0) return [];

  const occupied = await db.reservation.findMany({
    where: {
      roomTypeId,
      roomId: { not: null },
      id: excludeReservationId ? { not: excludeReservationId } : undefined,
      status: ReservationStatus.CHECKED_IN,
      checkInDate: { lt: checkOutDate },
      checkOutDate: { gt: checkInDate },
    },
    select: { roomId: true },
  });
  const occupiedRoomIds = new Set(occupied.map((r) => r.roomId));

  const eligible = rooms.filter((room) => !occupiedRoomIds.has(room.id));

  return options.limit ? eligible.slice(0, options.limit) : eligible;
}

export async function getAvailableRooms(input: CheckAvailabilityInput) {
  const { roomTypeId, checkInDate, checkOutDate, excludeReservationId } = input;

  const overlappingCount = await db.reservation.count({
    where: {
      roomTypeId,
      id: excludeReservationId ? { not: excludeReservationId } : undefined,
      status: { in: BLOCKING_STATUSES },
      checkInDate: { lt: checkOutDate },
      checkOutDate: { gt: checkInDate },
    },
  });

  const totalRooms = await db.room.count({
    where: { roomTypeId, isActive: true, deactivatedAt: null, status: "AVAILABLE" },
  });

  const availableSlots = Math.max(totalRooms - overlappingCount, 0);
  return findEligibleRooms(input, { limit: availableSlots });
}

export async function getAssignableRooms(input: CheckAvailabilityInput) {
  return findEligibleRooms(input);
}

export async function getAvailableRoomCount(input: CheckAvailabilityInput) {
  const { roomTypeId, checkInDate, checkOutDate, excludeReservationId } = input;

  const totalRooms = await db.room.count({
    where: { roomTypeId, isActive: true, deactivatedAt: null, status: "AVAILABLE" },
  });

  const reservedRooms = await db.reservation.count({
    where: {
      roomTypeId,
      id: excludeReservationId ? { not: excludeReservationId } : undefined,
      status: { in: BLOCKING_STATUSES },
      checkInDate: { lt: checkOutDate },
      checkOutDate: { gt: checkInDate },
    },
  });

  return Math.max(totalRooms - reservedRooms, 0);
}

export async function hasAvailableRooms(input: CheckAvailabilityInput) {
  return (await getAvailableRoomCount(input)) > 0;
}

export async function checkAvailability(input: CheckAvailabilityInput) {
  const count = await getAvailableRoomCount(input);
  return { available: count > 0, availableCount: count };
}