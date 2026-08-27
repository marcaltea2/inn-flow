"use client";

import { useState, useEffect } from "react";
import {
  MoreHorizontal,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { api, type RouterOutputs } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Badge } from "~/components/ui/badge";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";
import {
  PAYMENT_STATUS_STYLES,
  RESERVATION_STATUS_STYLES,
} from "~/lib/format-reservation";
import { formatCurrency } from "~/lib/format-currency";
import { formatDateRange } from "~/lib/format-date-range";
import { formatStayDuration } from "~/lib/format-stay-duration";

import { ReservationCreateDialog } from "./reservation-create-dialog";

type Reservation =
  RouterOutputs["reservation"]["getAll"]["reservations"][number];
type Board = "all" | "arrivals" | "departures" | "online";

const PAGE_SIZE = 10;

export function ReservationTable({ canManage }: { canManage: boolean }) {
  const utils = api.useUtils();
  const [board, setBoard] = useState<Board>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  const { data, isLoading } = api.reservation.getAll.useQuery({
    search: search || undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  const { data: onlineCount } =
    api.reservation.getOnlineRequestCount.useQuery();

  const [createOpen, setCreateOpen] = useState(false);
  const [checkInTarget, setCheckInTarget] = useState<Reservation | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Reservation | null>(null);
  const [extendTarget, setExtendTarget] = useState<Reservation | null>(null);

  const invalidate = () => utils.reservation.getAll.invalidate();
  const router = useRouter();

  const confirmOnline = api.reservation.confirmOnline.useMutation({
    onSuccess: async () => {
      toast.success("Reservation confirmed.");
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

  const markNoShow = api.reservation.noShow.useMutation({
    onSuccess: async () => {
      toast.success("Marked as no-show.");
      await invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const reservations = data?.reservations ?? [];
  const totalPages = data?.totalPages ?? 1;
  const colSpan = canManage ? 9 : 8;

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <Tabs
          value={board}
          onValueChange={(v) => {
            setBoard(v as Board);
            setPage(1);
          }}
        >
          <TabsList>
            <TabsTrigger value="all">All Reservations</TabsTrigger>
            <TabsTrigger value="arrivals">Arrivals</TabsTrigger>
            <TabsTrigger value="departures">Departures</TabsTrigger>
            <TabsTrigger value="online" className="gap-2">
              Online Booking
              {!!onlineCount && onlineCount > 0 && (
                <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-xs">
                  {onlineCount}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {canManage && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New Reservation
          </Button>
        )}
      </div>

      <div className="relative max-w-sm flex-1">
        <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input
          placeholder="Search guest, room number…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="pl-8"
        />
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Guest</TableHead>
              <TableHead>Room</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Stay Period</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead className="text-right">Total</TableHead>
              {canManage && <TableHead className="w-10" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell
                  colSpan={colSpan}
                  className="text-muted-foreground h-24 text-center"
                >
                  Loading…
                </TableCell>
              </TableRow>
            )}
            {!isLoading && reservations.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={colSpan}
                  className="text-muted-foreground h-24 text-center"
                >
                  {search
                    ? "No reservations match your search."
                    : `No ${board === "all" ? "reservations" : board} to show.`}
                </TableCell>
              </TableRow>
            )}
            {reservations.map((row) => {
              const isPending = row.status === "PENDING";
              const isConfirmed = row.status === "CONFIRMED";
              const isCheckedIn = row.status === "CHECKED_IN";
              const isCheckedOut = row.status === "CHECKED_OUT";
              const isOnline = row.bookingSource === "ONLINE" && isPending;

              return (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">
                    {row.guest.firstName} {row.guest.lastName}
                  </TableCell>
                  <TableCell>
                    {row.roomType.name}
                    {row.room?.number && (
                      <span className="text-muted-foreground ml-1 text-xs">
                        #{row.room.number}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {formatStayDuration(row.checkInDate, row.checkOutDate)}
                  </TableCell>
                  <TableCell>
                    {formatDateRange(row.checkInDate, row.checkOutDate)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={RESERVATION_STATUS_STYLES[row.status]}
                    >
                      {row.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={PAYMENT_STATUS_STYLES[row.paymentStatus]}
                    >
                      {row.paymentStatus.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(Number(row.totalAmount))}
                  </TableCell>
                  {canManage && (
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          }
                        />
                        <DropdownMenuContent align="end">
                          {isOnline && (
                            <>
                              <DropdownMenuItem
                                onClick={() =>
                                  router.push(`/reservations/${row.id}`)
                                }
                              >
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  confirmOnline.mutate({
                                    reservationId: row.id,
                                  })
                                }
                              >
                                Confirm
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => setCancelTarget(row)}
                              >
                                Decline
                              </DropdownMenuItem>
                            </>
                          )}
                          {isConfirmed && !isOnline && (
                            <>
                              <DropdownMenuItem
                                onClick={() => setCheckInTarget(row)}
                              >
                                Check In
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  markNoShow.mutate({ reservationId: row.id })
                                }
                              >
                                Mark No-show
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  router.push(`/reservations/${row.id}`)
                                }
                              >
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => setCancelTarget(row)}
                              >
                                Cancel
                              </DropdownMenuItem>
                            </>
                          )}
                          {isCheckedIn && (
                            <>
                              <DropdownMenuItem
                                onClick={() =>
                                  router.push(`/reservations/${row.id}`)
                                }
                              >
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setExtendTarget(row)}
                              >
                                Extend Stay
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  checkOut.mutate({ reservationId: row.id })
                                }
                              >
                                Check Out
                              </DropdownMenuItem>
                            </>
                          )}
                          {isCheckedOut && (
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(`/reservations/${row.id}`)
                              }
                            >
                              View Details
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground text-sm">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}

      <ReservationCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={invalidate}
      />

      {/* {checkInTarget && (
        <AssignRoomCheckInDialog
          reservationId={checkInTarget.id}
          roomTypeId={checkInTarget.roomTypeId}
          open={!!checkInTarget}
          onOpenChange={(open) => !open && setCheckInTarget(null)}
          onSuccess={invalidate}
        />
      )}

      {cancelTarget && (
        <CancelReservationDialog
          reservationId={cancelTarget.id}
          open={!!cancelTarget}
          onOpenChange={(open) => !open && setCancelTarget(null)}
          onSuccess={invalidate}
        />
      )}

      {extendTarget && (
        <ExtendReservationDialog
          reservationId={extendTarget.id}
          currentCheckOutDate={new Date(extendTarget.checkOutDate)}
          open={!!extendTarget}
          onOpenChange={(open) => !open && setExtendTarget(null)}
          onSuccess={invalidate}
        />
      )} */}
    </>
  );
}
