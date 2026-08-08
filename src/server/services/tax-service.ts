import { db } from "~/server/db";
import { Prisma } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import type {
  CreateTaxInput,
  GetAllTaxesInput,
  UpdateTaxInput,
} from "../validations/tax-validation";

const taxSelect = {
  id: true,
  name: true,
  code: true,
  valueType: true,
  value: true,
  deactivatedAt: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: { reservationTaxes: true },
  },
} satisfies Prisma.TaxSelect;

export async function createTax(
  data: CreateTaxInput,
  createdByUserId: string,
) {
  try {
    return await db.tax.create({
      data: {
        name: data.name,
        code: data.code,
        valueType: data.valueType,
        value: data.value,
        createdById: createdByUserId,
      },
      select: taxSelect,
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
        message: `Tax with this ${target} already exists.`,
      });
    }
    throw err;
  }
}

export async function updateTax(
  data: UpdateTaxInput,
  updatedByUserId: string,
) {
  const {
    taxId,
    name,
    code,
    valueType,
    value,
  } = data;
  try {
    return await db.tax.update({
      where: { id: taxId },
      data: {
        name: name,
        code: code ?? null,
        valueType: valueType,
        value: value,
        updatedById: updatedByUserId,
      },
      select: taxSelect,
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
        message: `Tax with this ${target} already exists.`,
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

export async function setTaxActive(
  taxId: string,
  isActive: boolean,
  actingUserId: string,
) {
  if (!isActive) {
    const tax = await db.tax.findUnique({
      where: { id: taxId },
      select: { id: true },
    });

    if (!tax) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Tax not found.",
      });
    }

    // const activeReservationCount = await db.reservation.count({
    //   where: {
    //     status: { in: ["CONFIRMED", "CHECKED_IN"] },
    //     reservationTaxes: {
    //       some: { taxId },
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

  return db.tax.update({
    where: { id: taxId },
    data: {
      deactivatedAt: isActive ? null : new Date(),
      deactivatedById: isActive ? null : actingUserId,
      updatedById: actingUserId,
    },
    select: taxSelect,
  });
}

export async function getAllTaxes(input: GetAllTaxesInput) {
  const { search, page, pageSize } = input;

  const where: Prisma.TaxWhereInput = {
    ...(search && {
      name: { contains: search, mode: "insensitive" },
    }),
  };

  const [taxes, total] = await Promise.all([
    db.tax.findMany({
      where,
      select: taxSelect,
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.tax.count({ where }),
  ]);

  return {
    taxes,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getTaxById(taxId: string) {
  const tax = await db.tax.findUnique({
    where: { id: taxId },
    select: taxSelect,
  });

  if (!tax) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Tax not found." });
  }

  return tax;
}
