"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { api, type RouterOutputs } from "~/trpc/react";
import {
  updateTaxSchema,
  type UpdateTaxFormInput,
} from "~/server/validations/tax-validation";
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

type Tax = RouterOutputs["tax"]["getAll"]["taxes"][number];
export function TaxEditDialog({
  tax,
  open,
  onOpenChange,
  onSuccess,
}: {
  tax: Tax;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const form = useForm<UpdateTaxFormInput>({
    resolver: zodResolver(updateTaxSchema),
    defaultValues: {
      taxId: tax.id,
      name: tax.name,
      code: tax.code ?? "",
      valueType: tax.valueType,
      value: Number(tax.value),
    },
  });

  const valueType = form.watch("valueType");

  const updateMutation = api.tax.update.useMutation({
    onSuccess: () => {
      toast.success("Tax updated");
      onOpenChange(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit tax</DialogTitle>
          <DialogDescription>
            Update the tax details, eligibility requirements, and approval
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
              placeholder="e.g. Value-added Tax"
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
            <Label htmlFor="code">Tax code</Label>
            <Input
              id="code"
              placeholder="e.g. VAT12"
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
