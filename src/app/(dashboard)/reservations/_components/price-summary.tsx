"use client";

import { RateType } from "@prisma/client";
import { Separator } from "~/components/ui/separator";
import { api } from "~/trpc/react";
import { formatCurrency } from "~/lib/format-currency";

interface PriceSummaryProps {
  roomTypeId: string;
  reservationType?: RateType;
  checkInDate?: Date;
  checkOutDate?: Date;
  durationHours?: number;
  discountId: string | null;
}

export function PriceSummary({
  roomTypeId,
  reservationType,
  checkInDate,
  checkOutDate,
  durationHours,
  discountId,
}: PriceSummaryProps) {
  if (!reservationType) {
    return null;
  }

  const isHourly = reservationType === RateType.HOURLY;

  const validCheckIn =
    checkInDate instanceof Date &&
    !Number.isNaN(checkInDate.getTime());

  const validCheckOut =
    checkOutDate instanceof Date &&
    !Number.isNaN(checkOutDate.getTime());

  const pricingEnabled = isHourly
    ? !!roomTypeId &&
      validCheckIn &&
      typeof durationHours === "number" &&
      durationHours > 0
    : !!roomTypeId &&
      validCheckIn &&
      validCheckOut &&
      checkInDate < checkOutDate;

  const pricingQuery = api.reservation.previewPricing.useQuery(
    isHourly
      ? {
          roomTypeId,
          reservationType,
          checkInDate: checkInDate!,
          durationHours: durationHours!,
          discountId,
        }
      : {
          roomTypeId,
          reservationType,
          checkInDate: checkInDate!,
          checkOutDate: checkOutDate!,
          discountId,
        },
    {
      enabled: pricingEnabled,
    },
  );

  if (!pricingEnabled) {
    return (
      <p className="text-sm text-muted-foreground">
        {isHourly
          ? "Select a duration to see pricing."
          : "Select your check-out date to see pricing."}
      </p>
    );
  }

  if (pricingQuery.isLoading || pricingQuery.isFetching) {
    return (
      <p className="text-sm text-muted-foreground">
        Calculating...
      </p>
    );
  }

  if (pricingQuery.isError) {
    return (
      <p className="text-sm text-destructive">
        {pricingQuery.error.message}
      </p>
    );
  }

  const pricing = pricingQuery.data;

  if (!pricing) {
    return null;
  }

  return (
    <div className="space-y-1.5 text-sm">
      {isHourly && (
        <div className="flex justify-between text-muted-foreground">
          <span>Check-out</span>

          <span>
            {new Date(pricing.checkOutDate).toLocaleString("en-PH", {
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </span>
        </div>
      )}

      <div className="flex justify-between">
        <span>Subtotal</span>

        <span>
          {formatCurrency(Number(pricing.totals.subtotal))}
        </span>
      </div>

      {Number(pricing.totals.discountTotal) > 0 && (
        <div className="flex justify-between text-muted-foreground">
          <span>Discounts</span>

          <span>
            -{formatCurrency(Number(pricing.totals.discountTotal))}
          </span>
        </div>
      )}

      <div className="flex justify-between text-muted-foreground">
        <span>Taxes</span>

        <span>
          {formatCurrency(Number(pricing.totals.taxTotal))}
        </span>
      </div>

      <Separator className="my-1" />

      <div className="flex justify-between text-base font-semibold">
        <span>Total</span>

        <span>
          {formatCurrency(Number(pricing.totals.totalAmount))}
        </span>
      </div>
    </div>
  );
}