"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api, type RouterOutputs } from "~/trpc/react";
import {
  createReservationSchema,
  type CreateReservationFormInput,
  type CreateReservationInput,
} from "~/server/validations/reservation-validation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { formatString } from "~/lib/format-string";
import { RateType, BookingSource } from "@prisma/client";
import { HourlyPlanPicker } from "./hourly-plan-picker";
import { GuestCombobox } from "./guest-combobox";
import { cn } from "~/lib/utils";
import { DiscountPicker } from "./discount-picker";
import { PriceSummary } from "./price-summary";
import { StayDateRangePicker } from "./stay-date-range-picker";
import { DateTimePicker } from "./date-time-picker";

type SelectedGuest = RouterOutputs["guest"]["searchGuests"][number];

function FormCard({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("bg-muted/30 rounded-lg border p-4", className)}>
      <h3 className="text-foreground mb-3 text-sm font-medium">{title}</h3>
      <div className="flex flex-col gap-4">{children}</div>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}

export function ReservationCreateDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const [selectedGuest, setSelectedGuest] = useState<SelectedGuest | null>(
    null,
  );

  const { data: roomTypesData } = api.roomType.getAll.useQuery(
    { pageSize: 100 },
    { enabled: open },
  );

  const form = useForm<
    CreateReservationFormInput,
    unknown,
    CreateReservationInput
  >({
    resolver: zodResolver(createReservationSchema),
    defaultValues: {
      guestId: "",
      roomTypeId: "",
      reservationType: RateType.NIGHTLY,
      bookingSource: BookingSource.FRONT_DESK,
      adults: 1,
      children: 0,
      discountId: null,
    },
  });

  useEffect(() => {
    form.setValue("guestId", selectedGuest?.id ?? "", {
      shouldValidate: !!selectedGuest,
    });
  }, [selectedGuest, form]);

  const bookingSource = form.watch("bookingSource");
  const reservationType = form.watch("reservationType");
  const isHourly = reservationType === RateType.HOURLY;
  const roomTypeId = form.watch("roomTypeId");
  const checkInDate = form.watch("checkInDate");
  const checkOutDate = form.watch("checkOutDate");
  const durationHours = form.watch("durationHours");
  const selectedRoomType = roomTypesData?.roomTypes.find(
    (rt) => rt.id === roomTypeId,
  );
  const discountId = form.watch("discountId") ?? null;

  const isValidCheckInDate =
    checkInDate instanceof Date && !isNaN(checkInDate.getTime());

  const datesValid = isHourly
    ? !!roomTypeId && isValidCheckInDate && !!durationHours
    : !!roomTypeId && isValidCheckInDate && !!checkOutDate;

  const createMutation = api.reservation.create.useMutation({
    onSuccess: () => {
      toast.success("Reservation created");
      form.reset();
      setSelectedGuest(null);
      onOpenChange(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  function handleClose() {
    form.reset();
    setSelectedGuest(null);
    onOpenChange(false);
  }

  function handleTypeChange(type: RateType) {
    form.setValue("reservationType", type, { shouldValidate: true });
    form.setValue("checkInDate", undefined as unknown as Date);
    form.setValue("checkOutDate", undefined);
    form.setValue("durationHours", undefined);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => (o ? onOpenChange(o) : handleClose())}
    >
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New Reservation</DialogTitle>
          <DialogDescription>
            Select a guest, room type, and stay period to create a reservation.
          </DialogDescription>
        </DialogHeader>

        <form
          id="create-reservation-form"
          onSubmit={form.handleSubmit((values) =>
            createMutation.mutate(values),
          )}
          className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 py-2"
        >
          <FormCard title="Guest & Room">
            <Field label="Guest" error={form.formState.errors.guestId?.message}>
              <GuestCombobox
                value={selectedGuest}
                onChange={setSelectedGuest}
              />
            </Field>

            <Field
              label="Room type"
              htmlFor="roomTypeId"
              error={form.formState.errors.roomTypeId?.message}
            >
              <Select
                value={roomTypeId}
                onValueChange={(v) => {
                  if (v)
                    form.setValue("roomTypeId", v, { shouldValidate: true });
                }}
              >
                <SelectTrigger id="roomTypeId">
                  <SelectValue>
                    {selectedRoomType?.name ?? "Select a room type"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {roomTypesData?.roomTypes.map((roomType) => (
                    <SelectItem key={roomType.id} value={roomType.id}>
                      {roomType.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </FormCard>

          <FormCard title="Booking Details">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Reservation type" htmlFor="reservationType">
                <Select
                  value={reservationType}
                  onValueChange={(v) => {
                    if (v) handleTypeChange(v);
                  }}
                >
                  <SelectTrigger id="reservationType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(RateType).map((rt) => (
                      <SelectItem key={rt} value={rt}>
                        {formatString(rt)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Booking source" htmlFor="bookingSource">
                <Select
                  value={bookingSource}
                  onValueChange={(v) => {
                    if (v)
                      form.setValue("bookingSource", v, {
                        shouldValidate: true,
                      });
                  }}
                >
                  <SelectTrigger id="bookingSource">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(BookingSource).map((bs) => (
                      <SelectItem key={bs} value={bs}>
                        {formatString(bs)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </FormCard>

          <FormCard title={isHourly ? "Stay Period — Hourly" : "Stay Period"}>
            {" "}
            {isHourly ? (
              <>
                {/* Hourly Check-in */}
                <DateTimePicker
                  value={checkInDate}
                  onChange={(date) =>
                    form.setValue("checkInDate", date, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  error={form.formState.errors.checkInDate?.message}
                />
                {/* Hourly Duration */}
                <div className="flex flex-col gap-1.5">
                  {!roomTypeId ? (
                    <p className="text-muted-foreground text-sm">
                      Select a room type to see available durations.
                    </p>
                  ) : !isValidCheckInDate ? (
                    <p className="text-muted-foreground text-sm">
                      Enter a check-in date &amp; time to see available
                      durations.
                    </p>
                  ) : (
                    <HourlyPlanPicker
                      roomTypeId={roomTypeId}
                      checkInDate={checkInDate}
                      value={durationHours}
                      onChange={(hours) =>
                        form.setValue("durationHours", hours, {
                          shouldValidate: true,
                        })
                      }
                    />
                  )}
                  {form.formState.errors.durationHours && (
                    <p className="text-destructive text-xs">
                      {form.formState.errors.durationHours.message}
                    </p>
                  )}
                </div>
              </>
            ) : (
              /* Nightly */
              <StayDateRangePicker
                value={{ from: checkInDate, to: checkOutDate }}
                onChange={({ from, to }) => {
                  form.setValue("checkInDate", from, { shouldValidate: true });
                  form.setValue("checkOutDate", to, { shouldValidate: true });
                }}
                error={
                  form.formState.errors.checkInDate?.message ??
                  form.formState.errors.checkOutDate?.message
                }
              />
            )}
          </FormCard>

          <FormCard title="Occupancy">
            <div className="grid grid-cols-2 gap-4">
              <Field
                label="Adults"
                htmlFor="adults"
                error={form.formState.errors.adults?.message}
              >
                <Input
                  id="adults"
                  type="number"
                  min="1"
                  {...form.register("adults")}
                />
              </Field>

              <Field
                label="Children"
                htmlFor="children"
                error={form.formState.errors.children?.message}
              >
                <Input
                  id="children"
                  type="number"
                  min="0"
                  {...form.register("children")}
                />
              </Field>
            </div>
          </FormCard>
          <FormCard title="Discounts">
            <DiscountPicker
              value={discountId}
              onChange={(id) =>
                form.setValue("discountId", id, { shouldValidate: true })
              }
            />
          </FormCard>
          <FormCard title="Price Summary">
            <PriceSummary
              roomTypeId={roomTypeId}
              reservationType={reservationType}
              checkInDate={checkInDate}
              checkOutDate={checkOutDate}
              durationHours={durationHours}
              discountId={discountId}
            />
          </FormCard>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-reservation-form"
            disabled={!datesValid || !selectedGuest || createMutation.isPending}
          >
            {createMutation.isPending ? "Creating…" : "Create reservation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
