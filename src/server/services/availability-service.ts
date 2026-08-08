import { ReservationStatus } from "@prisma/client";
import { db } from "~/server/db";
import type { CheckAvailabilityInput } from "../validations/reservation-validation";

const BLOCKING_STATUSES: ReservationStatus[] = [
  ReservationStatus.PENDING,
  ReservationStatus.CONFIRMED,
  ReservationStatus.CHECKED_IN,
];

export async function getAvailableRooms(input: CheckAvailabilityInput) {
  const { roomTypeId, checkInDate, checkOutDate, excludeReservationId } = input;

  return db.room.findMany({
    where: {
      roomTypeId,
      isActive: true,
      deactivatedAt: null,
      status: "AVAILABLE",
      reservations: {
        none: {
          id: excludeReservationId ? { not: excludeReservationId } : undefined,
          status: {
            in: BLOCKING_STATUSES,
          },

          checkInDate: {
            lt: checkOutDate,
          },

          checkOutDate: {
            gt: checkInDate,
          },
        },
      },
    },

    orderBy: [
      {
        floor: "asc",
      },
      {
        number: "asc",
      },
    ],
  });
}

export async function getAvailableRoomCount(input: CheckAvailabilityInput) {
  const rooms = await getAvailableRooms(input);

  return rooms.length;
}

export async function hasAvailableRooms(input: CheckAvailabilityInput) {
  const count = await getAvailableRoomCount(input);

  return count > 0;
}
