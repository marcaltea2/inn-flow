import { db } from "~/server/db";
import { Prisma } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import type {
  CreatePromotionInput,
  GetAllPromotionsInput,
  UpdatePromotionInput,
} from "../validations/promotion-validation";

const promotionSelect = {
  id: true,
  name: true,
  code: true,
  valueType: true,
  value: true,
  maxUses: true,
  bookingStart: true,
  bookingEnd: true,
  stayStart: true,
  stayEnd: true,
  deactivatedAt: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: { reservationPromotions: true },
  },
} satisfies Prisma.PromotionSelect;


export async function createPromotion(
  data: CreatePromotionInput,
  createdByUserId: string,
) {
  try {
    return await db.promotion.create({
      data: {
        name: data.name,
        code: data.code,
        valueType: data.valueType,
        value: data.value,
        maxUses: data.maxUses,
        bookingStart: data.bookingStart ? new Date(data.bookingStart) : null,
        bookingEnd: data.bookingEnd ? new Date(data.bookingEnd) : null,
        stayStart: data.stayStart ? new Date(data.stayStart) : null,
        stayEnd: data.stayEnd ? new Date(data.stayEnd) : null,
        createdById: createdByUserId,
      },
      select: promotionSelect,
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
        message: `Promotion with this ${target} already exists.`,
      });
    }
    throw err;
  }
}

export async function updatePromotion(
  data: UpdatePromotionInput,
  updatedByUserId: string,
) {
  const {
    promotionId,
    name,
    code,
    valueType,
    value,
    maxUses,
    bookingStart,
    bookingEnd,
    stayStart,
    stayEnd,
  } = data;
  try {
    return await db.promotion.update({
      where: { id: promotionId },
      data: {
        name: name,
        code: code ?? null,
        valueType: valueType,
        value: value,
        maxUses: maxUses ?? null,
        bookingStart: bookingStart ? new Date(bookingStart) : null,
        bookingEnd: bookingEnd ? new Date(bookingEnd) : null,
        stayStart: stayStart ? new Date(stayStart) : null,
        stayEnd: stayEnd ? new Date(stayEnd) : null,
        updatedById: updatedByUserId,
      },
      select: promotionSelect,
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
        message: `Promotion with this ${target} already exists.`,
      });
    }
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Prmotion not found.",
      });
    }
    throw err;
  }
}

export async function setPromotionActive(
  promotionId: string,
  isActive: boolean,
  actingUserId: string,
) {
  if (!isActive) {
    const promotion = await db.promotion.findUnique({
      where: { id: promotionId },
      select: { id: true },
    });

    if (!promotion) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Promotion not found.",
      });
    }

    // const activeReservationCount = await db.reservation.count({
    //   where: {
    //     status: { in: ["CONFIRMED", "CHECKED_IN"] },
    //     reservationPromotions: {
    //       some: { promotionId },
    //     },
    //   },
    // });

    // if (activeReservationCount > 0) {
    //   throw new TRPCError({
    //     code: "CONFLICT",
    //     message: `Cannot deactivate — still used by ${activeReservationCount} active reservation(s).`,
    //   });
    // }
  }

  return db.promotion.update({
    where: { id: promotionId },
    data: {
      deactivatedAt: isActive ? null : new Date(),
      deactivatedById: isActive ? null : actingUserId,
      updatedById: actingUserId,
    },
    select: promotionSelect,
  });
}

export async function getAllPromotions(input: GetAllPromotionsInput) {
  const { search, page, pageSize } = input;

  const where: Prisma.PromotionWhereInput = {
    ...(search && {
      name: { contains: search, mode: "insensitive" },
    }),
  };

  const [promotions, total] = await Promise.all([
    db.promotion.findMany({
      where,
      select: promotionSelect,
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.promotion.count({ where }),
  ]);

  return {
    promotions,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getPromotionById(promotionId: string) {
  const promotion = await db.promotion.findUnique({
    where: { id: promotionId },
    select: promotionSelect,
  });

  if (!promotion) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Promotion not found." });
  }

  return promotion;
}
