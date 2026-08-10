"use client";

import { Label } from "~/components/ui/label";
import { Button } from "~/components/ui/button";
import { api } from "~/trpc/react";
import { formatCurrency } from "~/lib/format-currency";

const timeFmt = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

interface HourlyPlanPickerProps {
  roomTypeId: string;
  checkInDate: Date | undefined;
  value: number | undefined;
  onChange: (durationHours: number) => void;
}

export function HourlyPlanPicker({
  roomTypeId,
  checkInDate,
  value,
  onChange,
}: HourlyPlanPickerProps) {
  const { data: plans, isLoading } = api.reservation.getHourlyOptions.useQuery(
    { roomTypeId, checkInDate: checkInDate! },
    { enabled: !!roomTypeId && !!checkInDate },
  );

  if (!roomTypeId || !checkInDate) return null;
  if (isLoading)
    return (
      <p className="text-muted-foreground text-sm">Loading durations...</p>
    );
  if (!plans || plans.length === 0) {
    return (
      <p className="text-destructive text-sm">
        No hourly rates available for this date.
      </p>
    );
  }

  return (
    <div className="space-y-1.5">
      <Label>Duration</Label>
      <div className="flex flex-wrap gap-2">
        {plans.map((plan) => {
          const checkOutPreview = new Date(
            new Date(checkInDate).getTime() + plan.durationHours * 3_600_000,
          );
          return (
            <Button
              key={plan.durationHours}
              type="button"
              variant={value === plan.durationHours ? "default" : "outline"}
              className="flex h-auto flex-col gap-0.5 px-4 py-2"
              onClick={() => onChange(plan.durationHours)}
            >
              <span className="font-semibold">{plan.durationHours} hrs</span>
              <span className="text-xs opacity-80">
                {formatCurrency(Number(plan.rate))}
              </span>
              <span className="text-[10px] opacity-70">
                until {timeFmt.format(checkOutPreview)}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
