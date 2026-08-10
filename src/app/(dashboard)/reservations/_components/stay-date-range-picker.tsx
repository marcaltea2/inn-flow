"use client";

import * as React from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { Button } from "~/components/ui/button";
import { Calendar } from "~/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { cn } from "~/lib/utils";

interface StayDateRangePickerProps {
  value: {
    from: Date;
    to?: Date;
  };
  onChange: (range: {
    from: Date;
    to?: Date;
  }) => void;
  error?: string;
}

export function StayDateRangePicker({
  value,
  onChange,
  error,
}: StayDateRangePickerProps) {
  const range: DateRange = {
    from: value.from,
    to: value.to,
  };

  function handleSelect(selectedRange: DateRange | undefined) {
    if (!selectedRange?.from) {
      return;
    }

    onChange({
      from: selectedRange.from,
      to: selectedRange.to,
    });
  }

  return (
    <div className="flex flex-col gap-2">

      <Popover>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal",
                !range.from && "text-muted-foreground",
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />

              {range.from ? (
                range.to ? (
                  <span>
                    {format(range.from, "MMM d, yyyy")} –{" "}
                    {format(range.to, "MMM d, yyyy")}
                  </span>
                ) : (
                  format(range.from, "MMM d, yyyy")
                )
              ) : (
                "Select check-in and check-out dates"
              )}
            </Button>
          }
        />

        <PopoverContent
          className="w-auto p-0"
          align="start"
        >
          <Calendar
            mode="range"
            defaultMonth={range.from}
            selected={range}
            onSelect={handleSelect}
            numberOfMonths={2}
            disabled={{
              before: new Date(),
            }}
          />
        </PopoverContent>
      </Popover>

      {range.from && range.to && (
        <p className="text-muted-foreground text-xs">
          <span>
            Check-in: {format(range.from, "EEE, MMM d, yyyy")}
          </span>

          <span className="mx-1">·</span>

          <span>
            Check-out: {format(range.to, "EEE, MMM d, yyyy")}
          </span>
        </p>
      )}

      {error && (
        <p className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
