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

type Promotion = RouterOutputs["promotion"]["getAll"]["promotions"][number];

export function DeactivatePromotionDialog({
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
  const isActive = !promotion.deactivatedAt;

  const mutation = api.promotion.setActive.useMutation({
    onSuccess: () => {
      toast.success(isActive ? "promotion deactivated" : "promotion reactivated");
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
            {isActive ? "Deactivate" : "Reactivate"} &quot;{promotion.name}
            &quot;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isActive ? (
              <>
                It will no longer be selectable when assigning promotions to reservations. Existing promotions keep their history.
                {promotion._count.reservationPromotions > 0 && (
                  <span className="text-destructive mt-2 block font-medium">
                    Currently assigned to {promotion._count.reservationPromotions} reservation
                    {promotion._count.reservationPromotions === 1 ? "" : "s"} — you&apos;ll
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
            disabled={mutation.isPending || promotion._count.reservationPromotions > 0}
            onClick={() =>
              mutation.mutate({ promotionId: promotion.id, isActive: !isActive })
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
