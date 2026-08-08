import { db } from "~/server/db";
import { Prisma } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import type {
  CreateDiscountInput,
  GetAllDiscountsInput,
  UpdateDiscountInput,
} from "../validations/discount-validation";

const discountSelect = {
  id: true,
  name: true,
  code: true,
  valueType: true,
  value: true,
  requiresApproval: true,
  deactivatedAt: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: { reservationDiscounts: true },
  },
} satisfies Prisma.DiscountSelect;

export async function createDiscount(
  data: CreateDiscountInput,
  createdByUserId: string,
) {
  try {
    return await db.discount.create({
      data: {
        name: data.name,
        code: data.code,
        valueType: data.valueType,
        value: data.value,
        requiresApproval: data.requiresApproval,
        createdById: createdByUserId,
      },
      select: discountSelect,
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
        message: `Discount with this ${target} already exists.`,
      });
    }
    throw err;
  }
}

export async function updateDiscount(
  data: UpdateDiscountInput,
  updatedByUserId: string,
) {
  const {
    discountId,
    name,
    code,
    valueType,
    value,
    requiresApproval,
  } = data;
  try {
    return await db.discount.update({
      where: { id: discountId },
      data: {
        name: name,
        code: code ?? null,
        valueType: valueType,
        value: value,
        requiresApproval: requiresApproval,
        updatedById: updatedByUserId,
      },
      select: discountSelect,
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
        message: `Discount with this ${target} already exists.`,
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

export async function setDiscountActive(
  discountId: string,
  isActive: boolean,
  actingUserId: string,
) {
  if (!isActive) {
    const discount = await db.discount.findUnique({
      where: { id: discountId },
      select: { id: true },
    });

    if (!discount) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Discount not found.",
      });
    }

    // const activeReservationCount = await db.reservation.count({
    //   where: {
    //     status: { in: ["CONFIRMED", "CHECKED_IN"] },
    //     reservationDiscounts: {
    //       some: { discountId },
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

  return db.discount.update({
    where: { id: discountId },
    data: {
      deactivatedAt: isActive ? null : new Date(),
      deactivatedById: isActive ? null : actingUserId,
      updatedById: actingUserId,
    },
    select: discountSelect,
  });
}

export async function getAllDiscounts(input: GetAllDiscountsInput) {
  const { search, page, pageSize } = input;

  const where: Prisma.DiscountWhereInput = {
    ...(search && {
      name: { contains: search, mode: "insensitive" },
    }),
  };

  const [discounts, total] = await Promise.all([
    db.discount.findMany({
      where,
      select: discountSelect,
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.discount.count({ where }),
  ]);

  return {
    discounts,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getDiscountById(discountId: string) {
  const discount = await db.discount.findUnique({
    where: { id: discountId },
    select: discountSelect,
  });

  if (!discount) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Discount not found." });
  }

  return discount;
}

export async function getActiveDiscounts() {
  return db.discount.findMany({
    where: { deactivatedAt: null },
    select: discountSelect,
    orderBy: { name: "asc" },
  });
}