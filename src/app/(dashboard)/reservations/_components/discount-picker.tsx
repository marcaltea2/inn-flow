"use client";

import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { Label } from "~/components/ui/label";
import { api } from "~/trpc/react";

interface DiscountPickerProps {
  value: string | null;
  onChange: (discountId: string | null) => void;
}

export function DiscountPicker({ value, onChange }: DiscountPickerProps) {
  const { data: discounts, isLoading } = api.discount.getActive.useQuery();

  if (isLoading)
    return (
      <p className="text-muted-foreground text-sm">Loading discounts...</p>
    );

  if (!discounts || discounts.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">No discounts available.</p>
    );
  }

  return (
    <RadioGroup
      value={value ?? "none"}
      onValueChange={(v: string) => onChange(v === "none" ? null : v)}
      className="flex flex-col gap-2"
    >
      <div className="flex items-center gap-2">
        <RadioGroupItem value="none" id="discount-none" />
        <Label htmlFor="discount-none" className="cursor-pointer font-normal">
          No discount
        </Label>
      </div>
      {discounts.map((discount) => (
        <div key={discount.id} className="flex items-center gap-2">
          <RadioGroupItem value={discount.id} id={`discount-${discount.id}`} />
          <Label
            htmlFor={`discount-${discount.id}`}
            className="cursor-pointer font-normal"
          >
            {discount.name}
            {discount.valueType === "PERCENTAGE" ? (
              <span className="text-muted-foreground ml-1 text-xs">
                ({Number(discount.value)}%)
              </span>
            ) : (
              <span className="text-muted-foreground ml-1 text-xs">
                (₱{Number(discount.value)})
              </span>
            )}
          </Label>
        </div>
      ))}
    </RadioGroup>
  );
}
