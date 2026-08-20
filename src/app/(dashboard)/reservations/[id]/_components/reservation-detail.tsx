"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  LogIn,
  LogOut,
  Ban,
  CalendarPlus,
  UserX,
  CheckCircle2,
  Pencil,
  MoreHorizontal,
} from "lucide-react";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Skeleton } from "~/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  RESERVATION_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
} from "~/lib/format-reservation";
import { formatStayDuration } from "~/lib/format-stay-duration";
import { StatusHistoryTimeline } from "./status-history-timeline";
import { BillingBreakdown } from "./billing-breakdown";
import { FolioPanel } from "./folio-panel";
import { AssignRoomCheckInDialog } from "./assign-room-checkin-dialog";
import { ExtendReservationDialog } from "./extend-reservation-dialog";
import { toast } from "sonner";

function DetailCard({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-card rounded-xl border">
      <div className="flex items-center justify-between border-b px-5 py-3.5">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

export function ReservationDetail({
  reservationId,
}: {
  reservationId: string;
}) {
  const router = useRouter();
  const utils = api.useUtils();
  const { data: reservation, isLoading } = api.reservation.getById.useQuery({
    reservationId,
  });

  const [checkInOpen, setCheckInOpen] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);

  const singleDateFmt = new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const invalidate = () =>
    utils.reservation.getById.invalidate({ reservationId });

  const noShow = api.reservation.noShow.useMutation({
    onSuccess: async () => {
      toast.success("Marked as no-show.");
      await invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const checkOut = api.reservation.checkOut.useMutation({
    onSuccess: async () => {
      toast.success("Guest checked out.");
      await invalidate();
    },
    onError: (err) =>
      toast.error(
        err.message || "Unable to check out — folio may not be settled.",
      ),
  });

  const confirmOnline = api.reservation.confirmOnline.useMutation({
    onSuccess: async () => {
      toast.success("Reservation confirmed.");
      await invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <p className="text-muted-foreground">Reservation not found.</p>
      </div>
    );
  }

  const isPending = reservation.status === "PENDING";
  const isConfirmed = reservation.status === "CONFIRMED";
  const isCheckedIn = reservation.status === "CHECKED_IN";
  const isCheckedOut = reservation.status === "CHECKED_OUT";
  const isTerminal =
    reservation.status === "CANCELLED" ||
    reservation.status === "NO_SHOW" ||
    isCheckedOut;
  const isOnlinePending = isPending && reservation.bookingSource === "ONLINE";

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold">
                {reservation.guest.firstName} {reservation.guest.lastName}
              </h1>
              <Badge
                variant="outline"
                className={RESERVATION_STATUS_STYLES[reservation.status]}
              >
                {reservation.status.replace("_", " ")}
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm">
              Reservation #{reservation.id.slice(-8).toUpperCase()} ·{" "}
              {reservation.roomType.name}
              {reservation.room?.number && ` · Room ${reservation.room.number}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOnlinePending && (
            <>
              <Button
                size="sm"
                className="gap-1.5"
                disabled={confirmOnline.isPending}
                onClick={() => confirmOnline.mutate({ reservationId })}
              >
                <CheckCircle2 className="h-4 w-4" />
                Confirm
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-destructive gap-1.5"
              >
                <Ban className="h-4 w-4" />
                Decline
              </Button>
            </>
          )}

          {isConfirmed && !isOnlinePending && (
            <>
              <Button
                size="sm"
                className="gap-1.5"
                onClick={() => setCheckInOpen(true)}
              >
                <LogIn className="h-4 w-4" />
                Check In
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                disabled={noShow.isPending}
                onClick={() => noShow.mutate({ reservationId })}
              >
                <UserX className="h-4 w-4" />
                No-show
              </Button>
            </>
          )}

          {isCheckedIn && (
            <>
              {reservation.reservationType === "NIGHTLY" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  onClick={() => setExtendOpen(true)}
                >
                  <CalendarPlus className="h-4 w-4" />
                  Extend Stay
                </Button>
              )}
              <Button
                size="sm"
                className="gap-1.5"
                disabled={checkOut.isPending}
                onClick={() => checkOut.mutate({ reservationId })}
              >
                <LogOut className="h-4 w-4" />
                Check Out
              </Button>
            </>
          )}

          {!isTerminal && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button size="sm" variant="outline" className="gap-1.5">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end">
                <DropdownMenuItem className="gap-2">
                  <Pencil className="h-4 w-4" />
                  Edit Reservation
                </DropdownMenuItem>

                {!isCheckedIn && (
                  <DropdownMenuItem className="text-destructive gap-2">
                    <Ban className="h-4 w-4" />
                    Cancel Reservation
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left column — stay details, billing, folio */}
        <div className="space-y-6 lg:col-span-2">
          <DetailCard title="Stay Details">
            <div className="grid grid-cols-2 gap-x-8">
              <div>
                <InfoRow
                  label="Type"
                  value={
                    reservation.reservationType === "HOURLY"
                      ? "Hourly"
                      : "Nightly"
                  }
                />
                <InfoRow
                  label="Check-in"
                  value={singleDateFmt.format(
                    new Date(reservation.checkInDate),
                  )}
                />
                <InfoRow
                  label="Check-out"
                  value={singleDateFmt.format(
                    new Date(reservation.checkOutDate),
                  )}
                />
                <InfoRow
                  label="Duration"
                  value={formatStayDuration(
                    reservation.checkInDate,
                    reservation.checkOutDate,
                  )}
                />
              </div>
              <div>
                <InfoRow label="Adults" value={reservation.adults} />
                <InfoRow label="Children" value={reservation.children} />
                <InfoRow
                  label="Booking Source"
                  value={reservation.bookingSource.replace("_", " ")}
                />
                <InfoRow
                  label="Payment"
                  value={
                    <Badge
                      variant="outline"
                      className={
                        PAYMENT_STATUS_STYLES[reservation.paymentStatus]
                      }
                    >
                      {reservation.paymentStatus.replace("_", " ")}
                    </Badge>
                  }
                />
              </div>
            </div>
          </DetailCard>

          <DetailCard title="Billing Breakdown">
            <BillingBreakdown reservation={reservation} />
          </DetailCard>

          {isCheckedIn || isCheckedOut ? (
            <DetailCard title="Folio">
              <FolioPanel folio={reservation.folio} />
            </DetailCard>
          ) : null}
        </div>

        {/* Right column — guest info, status history */}
        <div className="space-y-6">
          <DetailCard
            title="Guest"
            action={
              <Button variant="ghost" size="sm" className="h-7 text-xs">
                View Profile
              </Button>
            }
          >
            <InfoRow
              label="Name"
              value={`${reservation.guest.firstName} ${reservation.guest.lastName}`}
            />
            <InfoRow label="Email" value={reservation.guest.email ?? "—"} />
            <InfoRow label="Phone" value={reservation.guest.phone ?? "—"} />
          </DetailCard>

          <DetailCard title="Status History">
            <StatusHistoryTimeline history={reservation.statusHistory} />
          </DetailCard>
        </div>

        <AssignRoomCheckInDialog
          reservationId={reservation.id}
          roomTypeId={reservation.roomTypeId}
          checkInDate={new Date(reservation.checkInDate)}
          checkOutDate={new Date(reservation.checkOutDate)}
          open={checkInOpen}
          onOpenChange={setCheckInOpen}
          onSuccess={invalidate}
        />

        <ExtendReservationDialog
          reservationId={reservation.id}
          currentCheckOutDate={new Date(reservation.checkOutDate)}
          open={extendOpen}
          onOpenChange={setExtendOpen}
          onSuccess={invalidate}
        />
      </div>
    </div>
  );
}
