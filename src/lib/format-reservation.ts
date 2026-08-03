import type { RateType, PaymentStatus, ReservationStatus } from "@prisma/client";

const dateFmt = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-PH", {
  month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
});

export function formatStayDate(date: Date, type: RateType) {
  return (type === "HOURLY" ? dateTimeFmt : dateFmt).format(new Date(date));
}

export function formatGuestCount(adults: number, children: number) {
  return `${adults}A${children > 0 ? ` / ${children}C` : ""}`;
}

export const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  UNPAID: "bg-red-50 text-red-700 border-red-200",
  PARTIALLY_PAID: "bg-yellow-50 text-yellow-700 border-yellow-200",
  PAID: "bg-green-50 text-green-700 border-green-200",
  PARTIALLY_REFUNDED: "bg-blue-50 text-blue-700 border-blue-200",
  REFUNDED: "bg-gray-50 text-gray-700 border-gray-200",
  VOIDED: "bg-slate-50 text-slate-700 border-slate-200",
  FAILED: "bg-rose-50 text-rose-700 border-rose-200",
};

export const RESERVATION_STATUS_STYLES: Record<ReservationStatus, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  CHECKED_IN: "bg-green-100 text-green-800",
  CHECKED_OUT: "bg-gray-100 text-gray-600",
  CANCELLED: "bg-red-100 text-red-800",
  NO_SHOW: "bg-orange-100 text-orange-800",
};