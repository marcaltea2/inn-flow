"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api, type RouterOutputs } from "~/trpc/react";
import {
  updateRatePlanSchema,
  type UpdateRatePlanFormInput,
} from "~/server/validations/rate-plan-validation";
import { RateType, DayOfWeek } from "@prisma/client";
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
import { cn } from "~/lib/utils";
import { formatString } from "~/lib/format-string";

type RatePlan = RouterOutputs["ratePlan"]["getAll"]["ratePlans"][number];

function DayToggle({
  value,
  onChange,
}: {
  value: string[];
  onChange: (days: string[]) => void;
}) {
  function toggle(day: string) {
    onChange(
      value.includes(day) ? value.filter((d) => d !== day) : [...value, day],
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {Object.values(DayOfWeek).map((day) => (
        <button
          key={day}
          type="button"
          onClick={() => toggle(day)}
          className={cn(
            "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
            value.includes(day)
              ? "bg-primary text-primary-foreground border-primary"
              : "hover:bg-accent",
          )}
        >
          {day.slice(0, 3)}
        </button>
      ))}
    </div>
  );
}

function toDateInputValue(date?: Date | string | null) {
  if (!date) return undefined;
  return new Date(date).toISOString().slice(0, 10);
}

export function RatePlanEditDialog({
  ratePlan,
  open,
  onOpenChange,
  onSuccess,
}: {
  ratePlan: RatePlan;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const form = useForm<UpdateRatePlanFormInput>({
    resolver: zodResolver(updateRatePlanSchema),
    defaultValues: {
      ratePlanId: ratePlan.id,
      roomTypeId: ratePlan.roomTypeId,
      name: ratePlan.name,
      rateType: ratePlan.rateType,
      rate: Number(ratePlan.rate),
      excessHourRate: ratePlan.excessHourRate
        ? Number(ratePlan.excessHourRate)
        : undefined,
      durationHours: ratePlan.durationHours ?? undefined,
      daysOfWeek: ratePlan.daysOfWeek,
      effectiveFrom: toDateInputValue(ratePlan.effectiveFrom),
      effectiveTo: toDateInputValue(ratePlan.effectiveTo),
    },
  });

  const rateType = form.watch("rateType");
  const roomTypeId = form.watch("roomTypeId");
  const daysOfWeek = form.watch("daysOfWeek");
  const isHourly = rateType === "HOURLY";

  // Reset form values whenever a different rate plan is opened for editing
  useEffect(() => {
    form.reset({
      ratePlanId: ratePlan.id,
      roomTypeId: ratePlan.roomTypeId,
      name: ratePlan.name,
      rateType: ratePlan.rateType,
      rate: Number(ratePlan.rate),
      excessHourRate: ratePlan.excessHourRate
        ? Number(ratePlan.excessHourRate)
        : undefined,
      durationHours: ratePlan.durationHours ?? undefined,
      daysOfWeek: ratePlan.daysOfWeek,
      effectiveFrom: toDateInputValue(ratePlan.effectiveFrom),
      effectiveTo: toDateInputValue(ratePlan.effectiveTo),
    });
  }, [ratePlan, form]);

  const { data: roomTypesData } = api.roomType.getAll.useQuery(
    { pageSize: 100 },
    { enabled: open },
  );

  const selectedRoomType = roomTypesData?.roomTypes.find(
    (rt) => rt.id === roomTypeId,
  );

  const updateMutation = api.ratePlan.update.useMutation({
    onSuccess: () => {
      toast.success("Rate plan updated");
      onOpenChange(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit rate plan</DialogTitle>
          <DialogDescription>
            Update pricing and availability for this rate plan.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit((values) =>
            updateMutation.mutate(values),
          )}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...form.register("name")} autoComplete="off" />
            {form.formState.errors.name && (
              <p className="text-destructive text-sm">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="roomTypeId">Room type</Label>
            <Select
              value={roomTypeId}
              onValueChange={(v) => {
                if (v) form.setValue("roomTypeId", v, { shouldValidate: true });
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
            {form.formState.errors.roomTypeId && (
              <p className="text-destructive text-sm">
                {form.formState.errors.roomTypeId.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="rateType">Rate type</Label>
              <Select
                value={rateType}
                onValueChange={(v) => {
                  if (v) form.setValue("rateType", v, { shouldValidate: true });
                }}
              >
                <SelectTrigger id="rateType">
                  <SelectValue>{formatString(rateType)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {Object.values(RateType).map((rt) => (
                    <SelectItem key={rt} value={rt}>
                      {formatString(rt)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="rate">
                {isHourly ? "Base rate (per block)" : "Rate (nightly)"}
              </Label>
              <Input
                id="rate"
                type="number"
                step="0.01"
                min="0"
                {...form.register("rate")}
              />
              {form.formState.errors.rate && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.rate.message}
                </p>
              )}
            </div>
          </div>

          {isHourly && (
            <div className="grid grid-cols-2 gap-3 rounded-md border p-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="durationHours">Block duration (hours)</Label>
                <Input
                  id="durationHours"
                  type="number"
                  step="1"
                  min="1"
                  {...form.register("durationHours")}
                />
                {form.formState.errors.durationHours && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.durationHours.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="excessHourRate">Rate per excess hour</Label>
                <Input
                  id="excessHourRate"
                  type="number"
                  step="0.01"
                  min="0"
                  {...form.register("excessHourRate")}
                />
                {form.formState.errors.excessHourRate && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.excessHourRate.message}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label>Applies on</Label>
            <DayToggle
              value={daysOfWeek}
              onChange={(days) =>
                form.setValue(
                  "daysOfWeek",
                  days as UpdateRatePlanFormInput["daysOfWeek"],
                  { shouldValidate: true },
                )
              }
            />
            {form.formState.errors.daysOfWeek && (
              <p className="text-destructive text-sm">
                {form.formState.errors.daysOfWeek.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="effectiveFrom">Effective from (optional)</Label>
              <Input
                id="effectiveFrom"
                type="date"
                {...form.register("effectiveFrom")}
              />
              {form.formState.errors.effectiveFrom && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.effectiveFrom.message}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="effectiveTo">Effective to (optional)</Label>
              <Input
                id="effectiveTo"
                type="date"
                {...form.register("effectiveTo")}
              />
              {form.formState.errors.effectiveTo && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.effectiveTo.message}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
