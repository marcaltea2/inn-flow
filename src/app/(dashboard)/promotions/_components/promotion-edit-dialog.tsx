"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api, type RouterOutputs } from "~/trpc/react";
import {
  updatePromotionSchema,
  type UpdatePromotionFormInput,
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

type Promotion = RouterOutputs["promotion"]["getAll"]["promotions"][number];

function toDateInputValue(date?: Date | string | null) {
  if (!date) return undefined;
  return new Date(date).toISOString().slice(0, 10);
}

export function PromotionEditDialog({
  promotion,
  open,
  onOpenChange,
  onSuccess,
}: {
  promotion: Promotion;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const form = useForm<UpdatePromotionFormInput>({
    resolver: zodResolver(updatePromotionSchema),
    defaultValues: {
      promotionId: promotion.id,
      name: promotion.name,
      code: promotion.code ?? "",
      valueType: promotion.valueType,
      value: Number(promotion.value),
      maxUses: Number(promotion.maxUses),
      bookingStart: toDateInputValue(promotion.bookingStart),
      bookingEnd: toDateInputValue(promotion.bookingEnd),
      stayStart: toDateInputValue(promotion.stayStart),
      stayEnd: toDateInputValue(promotion.stayEnd),
    },
  });

  const valueType = form.watch("valueType");

  const updateMutation = api.promotion.update.useMutation({
    onSuccess: () => {
      toast.success("Promotion updated");
      onOpenChange(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit promotion</DialogTitle>
          <DialogDescription>
            Update the promotion&apos;s discount, booking and stay periods,
            and eligibility rules.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit((values) => updateMutation.mutate(values))}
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
                  if (v) form.setValue("valueType", v, { shouldValidate: true });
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
                placeholder={valueType === ValueType.PERCENTAGE ? "e.g. 10" : "e.g. 500"}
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