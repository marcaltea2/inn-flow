"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api } from "~/trpc/react";
import {
  createDiscountSchema,
  type CreateDiscountFormInput,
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

export function DiscountCreateDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const form = useForm<CreateDiscountFormInput>({
    resolver: zodResolver(createDiscountSchema),
    defaultValues: {
      name: "",
      code: "",
      valueType: ValueType.FIXED_AMOUNT,
      value: undefined,
      requiresApproval: false,
    },
  });

  const valueType = form.watch("valueType");
  const requiresApproval = form.watch("requiresApproval");

  const createMutation = api.discount.create.useMutation({
    onSuccess: () => {
      toast.success("Discount created");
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
          <DialogTitle>Add discount</DialogTitle>
          <DialogDescription>
            Create a new discount that can be applied to eligible reservations
            during booking or check-in.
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
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating…" : "Create discount"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
