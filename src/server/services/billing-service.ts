import { Prisma, ValueType } from "@prisma/client";
import type {
  DiscountSnapshot,
  ReservationRate,
  PromotionSnapshot,
  ReservationTotals,
  TaxSnapshot,
  PromotionLike,
  DiscountLike,
  TaxLike,
  CalculateReservationTotalsInput
} from "../types/reservation-types";

export function calculateSubtotal(nightlyRates: ReservationRate[]): Prisma.Decimal {
  return nightlyRates.reduce(
    (subtotal, rate) => subtotal.plus(rate.bookedRate),
    new Prisma.Decimal(0),
  );
}

export function calculatePromotionDiscount(
  subtotal: Prisma.Decimal,
  promotions: PromotionLike[],
): {
  discountTotal: Prisma.Decimal;
  reservationPromotions: PromotionSnapshot[];
} {
  let discountTotal = new Prisma.Decimal(0);

  const reservationPromotions: PromotionSnapshot[] = [];

  for (const promotion of promotions) {
    const appliedValue =
      promotion.valueType === ValueType.PERCENTAGE
        ? subtotal.mul(promotion.value).div(100).toDecimalPlaces(2)
        : promotion.value;

    discountTotal = discountTotal.plus(appliedValue);

    reservationPromotions.push({
      promotionId: promotion.id,
      promotionName: promotion.name,
      appliedValue,
    });
  }

  if (discountTotal.greaterThan(subtotal)) {
    discountTotal = subtotal;
  }

  return {
    discountTotal,
    reservationPromotions,
  };
}

export function calculateDiscount(
  amount: Prisma.Decimal,
  discounts: DiscountLike[],
): {
  discountTotal: Prisma.Decimal;
  reservationDiscounts: DiscountSnapshot[];
} {
  let discountTotal = new Prisma.Decimal(0);

  const reservationDiscounts: DiscountSnapshot[] = [];

  for (const discount of discounts) {
    const appliedValue =
      discount.valueType === ValueType.PERCENTAGE
        ? amount.mul(discount.value).div(100).toDecimalPlaces(2)
        : discount.value;

    discountTotal = discountTotal.plus(appliedValue);

    reservationDiscounts.push({
      discountId: discount.id,
      discountName: discount.name,
      appliedValue,
    });
  }

  if (discountTotal.greaterThan(amount)) {
    discountTotal = amount;
  }

  return {
    discountTotal,
    reservationDiscounts,
  };
}

export function calculateTax(
  taxableAmount: Prisma.Decimal,
  taxes: TaxLike[],
): {
  taxTotal: Prisma.Decimal;
  reservationTaxes: TaxSnapshot[];
} {
  let taxTotal = new Prisma.Decimal(0);

  const reservationTaxes: TaxSnapshot[] = [];

  for (const tax of taxes) {
    const appliedValue =
      tax.valueType === ValueType.PERCENTAGE
        ? taxableAmount.mul(tax.value).div(100).toDecimalPlaces(2)
        : tax.value;

    taxTotal = taxTotal.plus(appliedValue);

    reservationTaxes.push({
      taxId: tax.id,
      taxName: tax.name,
      appliedValue,
    });
  }

  return {
    taxTotal,
    reservationTaxes,
  };
}

export function calculateDiscountTotal(
  promotionDiscount: Prisma.Decimal,
  manualDiscount: Prisma.Decimal,
): Prisma.Decimal {
  return promotionDiscount.plus(manualDiscount);
}

export function calculateTaxTotal(
  reservationTaxes: TaxSnapshot[],
): Prisma.Decimal {
  return reservationTaxes.reduce(
    (total, tax) => total.plus(tax.appliedValue),
    new Prisma.Decimal(0),
  );
}

export function calculateTotal(
  subtotal: Prisma.Decimal,
  discountTotal: Prisma.Decimal,
  taxTotal: Prisma.Decimal,
): Prisma.Decimal {
  return subtotal.minus(discountTotal).plus(taxTotal);
}

export function calculateReservationTotals(
  input: CalculateReservationTotalsInput,
): ReservationTotals {
  const subtotal = calculateSubtotal(input.reservationRates);

  const promotionResult = calculatePromotionDiscount(
    subtotal,
    input.promotions,
  );

  const amountAfterPromotion = subtotal.minus(promotionResult.discountTotal);

  const discountResult = calculateDiscount(
    amountAfterPromotion,
    input.discounts,
  );

  const discountTotal = calculateDiscountTotal(
    promotionResult.discountTotal,
    discountResult.discountTotal,
  );

  const taxableAmount = subtotal.minus(discountTotal);
  const taxResult = calculateTax(taxableAmount, input.taxes);
  const taxTotal = calculateTaxTotal(taxResult.reservationTaxes);
  const totalAmount = calculateTotal(subtotal, discountTotal, taxTotal);

  return {
    subtotal,
    discountTotal,
    taxTotal,
    totalAmount,
    reservationPromotions: promotionResult.reservationPromotions,
    reservationDiscounts: discountResult.reservationDiscounts,
    reservationTaxes: taxResult.reservationTaxes,
  };
}
