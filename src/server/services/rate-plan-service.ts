import { db } from "~/server/db";
import { Prisma } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import type {
  CreateRatePlanInput,
  UpdateRatePlanInput,
  GetAllRatePlansInput,
} from "../validations/rate-plan-validation";

const ratePlanSelect = {
  id: true,
  roomTypeId: true,
  roomType: {
    select: { id: true, name: true },
  },
  rateType: true,
  name: true,
  rate: true,
  excessHourRate: true,
  durationHours: true,
  daysOfWeek: true,
  effectiveFrom: true,
  effectiveTo: true,
  deactivatedAt: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: { reservationRates: true },
  },
} satisfies Prisma.RatePlanSelect;

export async function createRatePlan(
  data: CreateRatePlanInput,
  createdByUserId: string,
) {
  try {
    return await db.ratePlan.create({
      data: {
        roomTypeId: data.roomTypeId,
        rateType: data.rateType,
        name: data.name,
        rate: data.rate,
        excessHourRate: data.excessHourRate,
        durationHours: data.durationHours,
        daysOfWeek: data.daysOfWeek,
        effectiveFrom: data.effectiveFrom ? new Date(data.effectiveFrom) : null,
        effectiveTo: data.effectiveTo ? new Date(data.effectiveTo) : null,
        createdById: createdByUserId,
      },
      select: ratePlanSelect,
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const target =
        (err.meta?.target as string[] | undefined)?.join(", ") ?? "field";
      throw new TRPCError({
        code: "CONFLICT",
        message: `Rate plan with this ${target} already exists.`,
      });
    }
    throw err;
  }
}

export async function updateRatePlan(
  data: UpdateRatePlanInput,
  updatedByUserId: string,
) {
  const {
    ratePlanId,
    rateType,
    name,
    rate,
    excessHourRate,
    durationHours,
    daysOfWeek,
    effectiveFrom,
    effectiveTo,
  } = data;

  try {
    return await db.ratePlan.update({
      where: { id: ratePlanId },
      data: {
        rateType,
        name,
        rate,
        excessHourRate,
        durationHours,
        daysOfWeek,
        effectiveFrom: effectiveFrom ? new Date(effectiveFrom) : null,
        effectiveTo: effectiveTo ? new Date(effectiveTo) : null,
        updatedById: updatedByUserId,
      },
      select: ratePlanSelect,
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const target =
        (err.meta?.target as string[] | undefined)?.join(", ") ?? "field";
      throw new TRPCError({
        code: "CONFLICT",
        message: `Rate plan with this ${target} already exists.`,
      });
    }
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Rate plan not found.",
      });
    }
    throw err;
  }
}

export async function setRatePlanActive(
  ratePlanId: string,
  isActive: boolean,
  actingUserId: string,
) {
  if (!isActive) {
    const ratePlan = await db.ratePlan.findUnique({
      where: { id: ratePlanId },
      select: { id: true },
    });

    if (!ratePlan) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Rate plan not found.",
      });
    }

    const activeReservationCount = await db.reservation.count({
      where: {
        status: { in: ["CONFIRMED", "CHECKED_IN"] },
        reservationRates: {
          some: { ratePlanId },
        },
      },
    });

    if (activeReservationCount > 0) {
      throw new TRPCError({
        code: "CONFLICT",
        message: `Cannot deactivate — still used by ${activeReservationCount} active reservation(s).`,
      });
    }
  }

  return db.ratePlan.update({
    where: { id: ratePlanId },
    data: {
      deactivatedAt: isActive ? null : new Date(),
      deactivatedById: isActive ? null : actingUserId,
      updatedById: actingUserId,
    },
    select: ratePlanSelect,
  });
}

export async function getAllRatePlans(input: GetAllRatePlansInput) {
  const { roomTypeId, search, page, pageSize } = input;

  const where: Prisma.RatePlanWhereInput = {
    ...(roomTypeId && { roomTypeId }),
    ...(search && {
      name: { contains: search, mode: "insensitive" },
    }),
  };

  const [ratePlans, total] = await Promise.all([
    db.ratePlan.findMany({
      where,
      select: ratePlanSelect,
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.ratePlan.count({ where }),
  ]);

  return {
    ratePlans,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getRatePlanById(ratePlanId: string) {
  const ratePlan = await db.ratePlan.findUnique({
    where: { id: ratePlanId },
    select: ratePlanSelect,
  });

  if (!ratePlan) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Rate plan not found." });
  }

  return ratePlan;
}
