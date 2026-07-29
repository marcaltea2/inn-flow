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
import { DiscountCreateDialog } from "./discount-create-dialog";
import { DiscountEditDialog } from "./discount-edit-dialog";
import { DeactivateDiscountDialog } from "./deactivate-discount-dialog";
import { ValueType } from "@prisma/client";

type Discount = RouterOutputs["discount"]["getAll"]["discounts"][number];

const PAGE_SIZE = 10;

function formatDiscountValue(discount: Discount) {
  return discount.valueType === ValueType.PERCENTAGE
    ? `${Number(discount.value)}%`
    : new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
      }).format(Number(discount.value));
}

export function DiscountsTable({ canManage }: { canManage: boolean }) {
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

  const { data, isLoading } = api.discount.getAll.useQuery({
    search: search || undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Discount | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<Discount | null>(
    null,
  );

  const invalidate = () => utils.discount.getAll.invalidate();

  const discounts = data?.discounts ?? [];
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
            Add discount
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
              <TableHead>Approval</TableHead>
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
            {!isLoading && discounts.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={colSpan}
                  className="text-muted-foreground h-24 text-center"
                >
                  {search
                    ? "No discounts match your search."
                    : "No discounts yet."}
                </TableCell>
              </TableRow>
            )}
            {discounts.map((discount) => {
              const isActive = !discount.deactivatedAt;
              return (
                <TableRow key={discount.id}>
                  <TableCell className="font-medium">{discount.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {discount.code ?? "—"}
                  </TableCell>
                  <TableCell>{formatDiscountValue(discount)}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {discount.requiresApproval ? "Yes" : "No"}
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
                            onClick={() => setEditTarget(discount)}
                          >
                            Edit details
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className={isActive ? "text-destructive" : ""}
                            onClick={() => setDeactivateTarget(discount)}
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

      <DiscountCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={invalidate}
      />

      {editTarget && (
        <DiscountEditDialog
          discount={editTarget}
          open={!!editTarget}
          onOpenChange={(open) => !open && setEditTarget(null)}
          onSuccess={invalidate}
        />
      )}

      {deactivateTarget && (
        <DeactivateDiscountDialog
          discount={deactivateTarget}
          open={!!deactivateTarget}
          onOpenChange={(open) => !open && setDeactivateTarget(null)}
          onSuccess={invalidate}
        />
      )}
    </>
  );
}
