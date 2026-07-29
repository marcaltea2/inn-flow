"use client";

import { useState, useEffect } from "react";
import {
  MoreHorizontal,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { api, type RouterOutputs } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Badge } from "~/components/ui/badge";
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
import { PromotionCreateDialog } from "./promotion-create-dialog";
import { PromotionEditDialog } from "./promotion-edit-dialog";
import { DeactivatePromotionDialog } from "./deactivate-promotion-dialog";
import { ValueType } from "@prisma/client";

type Promotion = RouterOutputs["promotion"]["getAll"]["promotions"][number];

const PAGE_SIZE = 10;

function formatPromotionValue(promotion: Promotion) {
  return promotion.valueType === ValueType.PERCENTAGE
    ? `${Number(promotion.value)}%`
    : new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
      }).format(Number(promotion.value));
}

function formatDateRange(start: Date | null, end: Date | null) {
  if (!start && !end) return "Always";
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  if (start && end) return `${fmt(start)} – ${fmt(end)}`;
  if (start) return `From ${fmt(start)}`;
  return `Until ${fmt(end!)}`;
}

export function PromotionTable({ canManage }: { canManage: boolean }) {
  const utils = api.useUtils();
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

  const { data, isLoading } = api.promotion.getAll.useQuery({
    search: search || undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Promotion | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<Promotion | null>(
    null,
  );

  const invalidate = () => utils.promotion.getAll.invalidate();

  const promotions = data?.promotions ?? [];
  const totalPages = data?.totalPages ?? 1;
  const colSpan = canManage ? 7 : 6;

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            placeholder="Search…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-8"
          />
        </div>
        {canManage && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Add promotion
          </Button>
        )}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Value</TableHead>
              <TableHead>Booking window</TableHead>
              <TableHead>Stay window</TableHead>
              <TableHead>Uses</TableHead>
              <TableHead>Status</TableHead>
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
            {!isLoading && promotions.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={colSpan}
                  className="text-muted-foreground h-24 text-center"
                >
                  {search
                    ? "No promotions match your search."
                    : "No promotions yet."}
                </TableCell>
              </TableRow>
            )}
            {promotions.map((promotion) => {
              const isActive = !promotion.deactivatedAt;
              return (
                <TableRow key={promotion.id}>
                  <TableCell className="font-medium">
                    {promotion.name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {promotion.code ?? "—"}
                  </TableCell>
                  <TableCell>{formatPromotionValue(promotion)}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {formatDateRange(
                      promotion.bookingStart,
                      promotion.bookingEnd,
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {formatDateRange(promotion.stayStart, promotion.stayEnd)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {promotion.maxUses
                      ? `${promotion.maxUses} max`
                      : "Unlimited"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={isActive ? "secondary" : "outline"}>
                      {isActive ? "Active" : "Deactivated"}
                    </Badge>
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
                          <DropdownMenuItem
                            onClick={() => setEditTarget(promotion)}
                          >
                            Edit details
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className={isActive ? "text-destructive" : ""}
                            onClick={() => setDeactivateTarget(promotion)}
                          >
                            {isActive ? "Deactivate" : "Reactivate"}
                          </DropdownMenuItem>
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

      <PromotionCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={invalidate}
      />

      {editTarget && (
        <PromotionEditDialog
          promotion={editTarget}
          open={!!editTarget}
          onOpenChange={(open) => !open && setEditTarget(null)}
          onSuccess={invalidate}
        />
      )}

      {deactivateTarget && (
        <DeactivatePromotionDialog
          promotion={deactivateTarget}
          open={!!deactivateTarget}
          onOpenChange={(open) => !open && setDeactivateTarget(null)}
          onSuccess={invalidate}
        />
      )}
    </>
  );
}
