"use client";

import { toast } from "sonner";
import { api, type RouterOutputs } from "~/trpc/react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";

type Discount = RouterOutputs["discount"]["getAll"]["discounts"][number];

export function DeactivateDiscountDialog({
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
  const isActive = !discount.deactivatedAt;

  const mutation = api.discount.setActive.useMutation({
    onSuccess: () => {
      toast.success(isActive ? "discount deactivated" : "discount reactivated");
      onOpenChange(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message), // surfaces the in-use CONFLICT message from the service layer
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isActive ? "Deactivate" : "Reactivate"} &quot;{discount.name}
            &quot;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isActive ? (
              <>
                It will no longer be selectable when assigning discounts to reservations. Existing discounts keep their history.
                {discount._count.reservationDiscounts > 0 && (
                  <span className="text-destructive mt-2 block font-medium">
                    Currently assigned to {discount._count.reservationDiscounts} reservation
                    {discount._count.reservationDiscounts === 1 ? "" : "s"} — you&apos;ll
                    need to unassign it there first.
                  </span>
                )}
              </>
            ) : (
              "It will become available again for assigning to a reservations."
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={mutation.isPending || discount._count.reservationDiscounts > 0}
            onClick={() =>
              mutation.mutate({ discountId: discount.id, isActive: !isActive })
            }
          >
            {mutation.isPending
              ? isActive
                ? "Deactivating…"
                : "Reactivating…"
              : isActive
                ? "Deactivate"
                : "Reactivate"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
