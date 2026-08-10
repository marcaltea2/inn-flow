"use client";

import * as React from "react";
import { format } from "date-fns";
import { CalendarIcon, Clock } from "lucide-react";

import { Button } from "~/components/ui/button";
import { Calendar } from "~/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { cn } from "~/lib/utils";

interface DateTimePickerProps {
  value?: Date;
  onChange: (date: Date) => void;
  error?: string;
}

export function DateTimePicker({
  value,
  onChange,
  error,
}: DateTimePickerProps) {
  const [open, setOpen] = React.useState(false);

  const timeValue = value
    ? format(value, "HH:mm")
    : format(new Date(), "HH:mm");

  function handleDateSelect(selectedDate: Date | undefined) {
    if (!selectedDate) {
      return;
    }

    const [hours, minutes] = timeValue.split(":").map(Number);

    if (hours === undefined || minutes === undefined) {
      return;
    }

    const updatedDate = new Date(selectedDate);

    updatedDate.setHours(hours, minutes, 0, 0);

    onChange(updatedDate);
  }

  function handleTimeChange(event: React.ChangeEvent<HTMLInputElement>) {
    const newTime = event.target.value;

    if (!value) {
      return;
    }

    const [hours, minutes] = newTime.split(":").map(Number);

    if (hours === undefined || minutes === undefined) {
      return;
    }

    const updatedDate = new Date(value);

    updatedDate.setHours(hours, minutes, 0, 0);

    onChange(updatedDate);
  }

  return (
    <div className="flex flex-col gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal",
                !value && "text-muted-foreground",
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />

              {value
                ? format(value, "EEE, MMM d, yyyy · h:mm a")
                : "Select check-in date & time"}
            </Button>
          }
        />

        <PopoverContent className="w-auto p-0" align="start">
          <div className="p-3">
            <Calendar
              mode="single"
              selected={value}
              onSelect={handleDateSelect}
              disabled={{
                before: new Date(),
              }}
            />

            <div className="border-t pt-3">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Clock className="h-4 w-4" />
                Check-in time
              </div>

              <input
                type="time"
                value={timeValue}
                onChange={handleTimeChange}
                className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
              />
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {value && (
        <p className="text-muted-foreground text-xs">
          Check-in: {format(value, "EEE, MMM d, yyyy · h:mm a")}
        </p>
      )}

      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}
