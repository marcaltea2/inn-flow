import type { Prisma } from "@prisma/client";
import type { ValueType } from "@prisma/client";
import type { BookingSource } from "@prisma/client";
import type { RateType } from "@prisma/client";

// Promotions
export interface PromotionLike {
  id: string;
  name: string;
  valueType: ValueType;
  value: Prisma.Decimal;
}
export interface PromotionSnapshot {
  promotionId: string;
  promotionName: string;
  appliedValue: Prisma.Decimal;
}

export interface PromotionCalculationResult {
  discountTotal: Prisma.Decimal;
  reservationPromotions: PromotionSnapshot[];
}

export interface GetApplicablePromotionsInput {
  bookingDate: Date;
  checkInDate: Date;
  checkOutDate: Date;
}

// Discounts

export interface DiscountLike {
  id: string;
  name: string;
  valueType: ValueType;
  value: Prisma.Decimal;
}

export interface DiscountSnapshot {
  discountId: string;
  discountName: string;
  appliedValue: Prisma.Decimal;
}

export interface DiscountCalculationResult {
  discountTotal: Prisma.Decimal;
  reservationDiscounts: DiscountSnapshot[];
}

// Taxes

export interface TaxLike {
  id: string;
  name: string;
  valueType: ValueType;
  value: Prisma.Decimal;
}

export interface TaxSnapshot {
  taxId: string;
  taxName: string;
  appliedValue: Prisma.Decimal;
}

export interface TaxCalculationResult {
  taxTotal: Prisma.Decimal;
  reservationTaxes: TaxSnapshot[];
}

// Price mapping
export interface ResolveNightlyRatesInput {
  roomTypeId: string;
  checkInDate: Date;
  checkOutDate: Date;
}

export interface ReservationRate {
  stayDate: Date;
  ratePlanId: string;
  ratePlanName: string;
  baseRate: Prisma.Decimal;
  bookedRate: Prisma.Decimal;
}

export interface FindApplicableRatePlanInput {
  roomTypeId: string;
  stayDate: Date;
  type: RateType;
  durationHours?: number;
}

// Reservation
export interface ReservationTotals {
  subtotal: Prisma.Decimal;
  discountTotal: Prisma.Decimal;
  taxTotal: Prisma.Decimal;
  totalAmount: Prisma.Decimal;
  reservationPromotions: PromotionSnapshot[];
  reservationDiscounts: DiscountSnapshot[];
  reservationTaxes: TaxSnapshot[];
}

export interface CalculateReservationTotalsInput {
  reservationRates: ReservationRate[];
  promotions: PromotionLike[];
  discounts: DiscountLike[];
  taxes: TaxLike[];
}

export interface ReservationPricingResult {
  checkInDate: Date;
  checkOutDate: Date;
  reservationRates: ReservationRate[];
  totals: ReservationTotals;
}

export type ReservationUpdateData = {
  guestId: string;
  roomTypeId: string;
  adults: number;
  children: number;
  bookingSource: BookingSource;
  reservationType: RateType;
};

export interface ReservationPricingRequest {
  roomTypeId: string;
  reservationType: RateType;
  checkInDate: Date;
  checkOutDate?: Date;
  durationHours?: number;
  discountId?: string | null;
  excludeReservationId?: string;
}

export interface BuildReservationDatesInput {
  reservationType: RateType;
  checkInDate: Date;
  checkOutDate?: Date;
  durationHours?: number;
}

export interface BuildReservationDatesResult {
  checkInDate: Date;
  checkOutDate: Date;
}
