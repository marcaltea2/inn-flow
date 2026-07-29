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

type Tax = RouterOutputs["tax"]["getAll"]["taxes"][number];

export function DeactivateTaxDialog({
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
  const isActive = !tax.deactivatedAt;

  const mutation = api.tax.setActive.useMutation({
    onSuccess: () => {
      toast.success(isActive ? "tax deactivated" : "tax reactivated");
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
            {isActive ? "Deactivate" : "Reactivate"} &quot;{tax.name}
            &quot;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isActive ? (
              <>
                It will no longer be selectable when assigning taxes to reservations. Existing taxes keep their history.
                {tax._count.reservationTaxes > 0 && (
                  <span className="text-destructive mt-2 block font-medium">
                    Currently assigned to {tax._count.reservationTaxes} reservation
                    {tax._count.reservationTaxes === 1 ? "" : "s"} — you&apos;ll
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
            disabled={mutation.isPending || tax._count.reservationTaxes > 0}
            onClick={() =>
              mutation.mutate({ taxId: tax.id, isActive: !isActive })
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
