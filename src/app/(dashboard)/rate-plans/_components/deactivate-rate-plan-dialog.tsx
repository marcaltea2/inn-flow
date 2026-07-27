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

type RatePlan = RouterOutputs["ratePlan"]["getAll"]["ratePlans"][number];

export function DeactivateRatePlanDialog({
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
  const isActive = !ratePlan.deactivatedAt;

  const mutation = api.ratePlan.setActive.useMutation({
    onSuccess: () => {
      toast.success(
        isActive ? "Rate plan deactivated" : "Rate plan reactivated",
      );
      onOpenChange(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isActive ? "Deactivate" : "Reactivate"} &quot;{ratePlan.name}
            &quot;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isActive ? (
              <>
                It will no longer be selectable when assigning rate plan to room type
                types. Existing rate plans keep their history.
                {ratePlan._count.reservationRates > 0 && (
                  <span className="text-destructive mt-2 block font-medium">
                    Currently assigned to {ratePlan._count.reservationRates} reservation
                    {ratePlan._count.reservationRates === 1 ? "" : "s"} — you&apos;ll
                    need to unassign it there first.
                  </span>
                )}
              </>
            ) : (
              "It will become available again for assigning to room types."
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={mutation.isPending || ratePlan._count.reservationRates > 0}
            onClick={() =>
              mutation.mutate({ ratePlanId: ratePlan.id, isActive: !isActive })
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
