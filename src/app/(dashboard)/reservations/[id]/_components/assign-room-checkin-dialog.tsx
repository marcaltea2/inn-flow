"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { Label } from "~/components/ui/label";
import { api } from "~/trpc/react";

export function AssignRoomCheckInDialog({
  reservationId,
  roomTypeId,
  checkInDate,
  checkOutDate,
  open,
  onOpenChange,
  onSuccess,
}: {
  reservationId: string;
  roomTypeId: string;
  checkInDate: Date;
  checkOutDate: Date;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const [roomId, setRoomId] = useState("");

  const { data: rooms, isLoading } = api.availability.getAssignableRooms.useQuery(
    { roomTypeId, checkInDate, checkOutDate, excludeReservationId: reservationId },
    { enabled: open },
  );

  const checkIn = api.reservation.checkIn.useMutation({
    onSuccess: () => {
      toast.success("Guest checked in.");
      onSuccess();
      onOpenChange(false);
      setRoomId("");
    },
    onError: (err) => toast.error(err.message),
  });

  function handleClose() {
    setRoomId("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(o) : handleClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Room & Check In</DialogTitle>
          <DialogDescription>
            Select an available room to complete check-in.
          </DialogDescription>
        </DialogHeader>

        {isLoading && <p className="text-muted-foreground text-sm">Loading available rooms...</p>}

        {!isLoading && rooms?.length === 0 && (
          <p className="text-destructive text-sm">
            No physical rooms of this type are currently available.
          </p>
        )}

        {!isLoading && rooms && rooms.length > 0 && (
          <RadioGroup value={roomId} onValueChange={(v: string) => setRoomId(v)} className="gap-2">
            {rooms.map((room) => (
              <div key={room.id} className="flex items-center gap-2 rounded-md border p-2">
                <RadioGroupItem value={room.id} id={room.id} />
                <Label htmlFor={room.id} className="flex-1 cursor-pointer">
                  Room {room.number}
                  <span className="text-muted-foreground ml-2 text-xs">Floor {room.floor}</span>
                </Label>
              </div>
            ))}
          </RadioGroup>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button
            disabled={!roomId || checkIn.isPending}
            onClick={() => checkIn.mutate({ reservationId, roomId })}
          >
            {checkIn.isPending ? "Checking in…" : "Check in"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}