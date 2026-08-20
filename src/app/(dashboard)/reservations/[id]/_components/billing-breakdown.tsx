import { Separator } from "~/components/ui/separator";
import { formatCurrency } from "~/lib/format-currency";
import type { RouterOutputs } from "~/trpc/react";

type Reservation = RouterOutputs["reservation"]["getById"];

export function BillingBreakdown({ reservation }: { reservation: Reservation }) {
  return (
    <div className="space-y-4">
      {/* Rate lines — one per night, or one flat line for hourly */}
      <div className="space-y-1.5">
        {reservation.reservationRates.map((rate) => (
          <div key={rate.id} className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              {rate.ratePlanName} — {new Date(rate.stayDate).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}
            </span>
            <span>{formatCurrency(Number(rate.bookedRate))}</span>
          </div>
        ))}
      </div>

      <Separator />

      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatCurrency(Number(reservation.subtotal))}</span>
        </div>

        {reservation.reservationPromotions.map((promo) => (
          <div key={promo.id} className="text-muted-foreground flex justify-between">
            <span>Promo — {promo.promotionName}</span>
            <span>-{formatCurrency(Number(promo.appliedValue))}</span>
          </div>
        ))}

        {reservation.reservationDiscounts.map((discount) => (
          <div key={discount.id} className="text-muted-foreground flex justify-between">
            <span>Discount — {discount.discountName}</span>
            <span>-{formatCurrency(Number(discount.appliedValue))}</span>
          </div>
        ))}

        {reservation.reservationTaxes.map((tax) => (
          <div key={tax.id} className="text-muted-foreground flex justify-between">
            <span>{tax.taxName}</span>
            <span>{formatCurrency(Number(tax.appliedValue))}</span>
          </div>
        ))}
      </div>

      <Separator />

      <div className="flex justify-between text-base font-semibold">
        <span>Total</span>
        <span>{formatCurrency(Number(reservation.totalAmount))}</span>
      </div>
    </div>
  );
}