"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api, type RouterOutputs } from "~/trpc/react";
import {
  updateDiscountSchema,
  type UpdateDiscountFormInput,
} from "~/server/validations/discount-validation";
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
import { Switch } from "~/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { formatString } from "~/lib/format-string";
import { ValueType } from "@prisma/client";

type Discount = RouterOutputs["discount"]["getAll"]["discounts"][number];
export function DiscountEditDialog({
  discount,
  open,
  onOpenChange,
  onSuccess,
}: {
  discount: Discount;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const form = useForm<UpdateDiscountFormInput>({
    resolver: zodResolver(updateDiscountSchema),
    defaultValues: {
      discountId: discount.id,
      name: discount.name,
      code: discount.code ?? "",
      valueType: discount.valueType,
      value: Number(discount.value),
      requiresApproval: discount.requiresApproval,
    },
  });

  const valueType = form.watch("valueType");
  const requiresApproval = form.watch("requiresApproval");

  const updateMutation = api.discount.update.useMutation({
    onSuccess: () => {
      toast.success("Discount updated");
      onOpenChange(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit discount</DialogTitle>
          <DialogDescription>
            Update the discount details, eligibility requirements, and approval
            settings.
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
            <Input
              id="name"
              placeholder="e.g. Senior Citizen"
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
            <Label htmlFor="code">Discount code</Label>
            <Input
              id="code"
              placeholder="e.g. SENIOR20"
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

          <div className="bg-border h-px" />

          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="requiresApproval">Requires approval</Label>
              <p className="text-muted-foreground text-xs">
                Front Desk must get manager sign-off before applying this
                discount.
              </p>
            </div>
            <Switch
              id="requiresApproval"
              className="mt-0.5 shrink-0"
              checked={requiresApproval}
              onCheckedChange={(checked) =>
                form.setValue("requiresApproval", checked, {
                  shouldValidate: true,
                })
              }
            />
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
