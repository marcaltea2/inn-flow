"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api } from "~/trpc/react";
import {
  createPromotionSchema,
  type CreatePromotionFormInput,
} from "~/server/validations/promotion-validation";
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
import { ValueType } from "@prisma/client";

export function PromotionCreateDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const form = useForm<CreatePromotionFormInput>({
    resolver: zodResolver(createPromotionSchema),
    defaultValues: {
      name: "",
      code: "",
      valueType: ValueType.FIXED_AMOUNT,
      value: undefined,
      maxUses: undefined,
      bookingStart: undefined,
      bookingEnd: undefined,
      stayStart: undefined,
      stayEnd: undefined,
    },
  });

  const valueType = form.watch("valueType");

  const createMutation = api.promotion.create.useMutation({
    onSuccess: () => {
      toast.success("Promotion created");
      form.reset();
      onOpenChange(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add promotion</DialogTitle>
          <DialogDescription>
            Create a promotion by defining its discount, booking and stay
            periods, and eligibility rules for qualifying reservations.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit((values) =>
            createMutation.mutate(values),
          )}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              placeholder="e.g. Summer Getaway"
              {...form.register("name")}
              autoComplete="off"
            />
            {form.formState.errors.name && (
              <p className="text-destructive text-sm">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="code">Promo code</Label>
            <Input
              id="code"
              placeholder="e.g. SUMMER2026"
              {...form.register("code")}
              autoComplete="off"
            />
            {form.formState.errors.code && (
              <p className="text-destructive text-sm">
                {form.formState.errors.code.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="valueType">Value type</Label>
              <Select
                value={valueType}
                onValueChange={(v) => {
                  if (v)
                    form.setValue("valueType", v, { shouldValidate: true });
                }}
              >
                <SelectTrigger id="valueType">
                  <SelectValue>{formatString(valueType)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {Object.values(ValueType).map((type) => (
                    <SelectItem key={type} value={type}>
                      {formatString(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="value">
                {valueType === ValueType.PERCENTAGE ? "Percentage" : "Amount"}
              </Label>
              <Input
                id="value"
                type="number"
                placeholder={
                  valueType === ValueType.PERCENTAGE ? "e.g. 10" : "e.g. 500"
                }
                {...form.register("value")}
              />
              {form.formState.errors.value && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.value.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="maxUses">Max uses</Label>
            <Input
              id="maxUses"
              type="number"
              placeholder="Leave blank for unlimited"
              {...form.register("maxUses")}
            />
            {form.formState.errors.maxUses && (
              <p className="text-destructive text-sm">
                {form.formState.errors.maxUses.message}
              </p>
            )}
          </div>

          <div className="bg-border h-px" />

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bookingStart">Booking window start</Label>
              <Input
                id="bookingStart"
                type="date"
                {...form.register("bookingStart")}
                autoComplete="off"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bookingEnd">Booking window end</Label>
              <Input
                id="bookingEnd"
                type="date"
                {...form.register("bookingEnd")}
                autoComplete="off"
              />
              {form.formState.errors.bookingEnd && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.bookingEnd.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="stayStart">Stay window start</Label>
              <Input
                id="stayStart"
                type="date"
                {...form.register("stayStart")}
                autoComplete="off"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="stayEnd">Stay window end</Label>
              <Input
                id="stayEnd"
                type="date"
                {...form.register("stayEnd")}
                autoComplete="off"
              />
              {form.formState.errors.stayEnd && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.stayEnd.message}
                </p>
              )}
            </div>
          </div>

          <p className="text-muted-foreground text-xs">
            Leave both blank for a promotion no expiration.
          </p>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating…" : "Create promotion"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
