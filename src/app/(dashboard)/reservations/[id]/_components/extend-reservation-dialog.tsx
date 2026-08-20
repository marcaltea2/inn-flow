"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CalendarIcon } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Label } from "~/components/ui/label";
import { Calendar } from "~/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "~/components/ui/popover";
import { cn } from "~/lib/utils";
import { api } from "~/trpc/react";

export function ExtendReservationDialog({
  reservationId,
  currentCheckOutDate,
  open,
  onOpenChange,
  onSuccess,
}: {
  reservationId: string;
  currentCheckOutDate: Date;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const [newDate, setNewDate] = useState<Date | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const extend = api.reservation.extend.useMutation({
    onSuccess: () => {
      toast.success("Stay extended.");
      onSuccess();
      onOpenChange(false);
      setNewDate(undefined);
    },
    onError: (err) => toast.error(err.message),
  });

  function handleClose() {
    setNewDate(undefined);
    onOpenChange(false);
  }

  const minSelectableDate = new Date(currentCheckOutDate.getTime() + 86_400_000);
  minSelectableDate.setHours(0, 0, 0, 0);

  const dateFmt = new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(o) : handleClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Extend Stay</DialogTitle>
          <DialogDescription>
            Current check-out: {dateFmt.format(currentCheckOutDate)}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="newCheckOutDate">New check-out date</Label>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger
              render={
                <Button
                  id="newCheckOutDate"
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !newDate && "text-muted-foreground",
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {newDate ? dateFmt.format(newDate) : "Select a date"}
                </Button>
              }
            />
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={newDate}
                onSelect={(date) => {
                  setNewDate(date);
                  setCalendarOpen(false);
                }}
                disabled={(date) => date < minSelectableDate}
                autoFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button
            disabled={!newDate || extend.isPending}
            onClick={() => newDate && extend.mutate({ reservationId, newCheckOutDate: newDate })}
          >
            Extend
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}