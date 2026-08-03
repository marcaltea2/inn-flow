"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, UserPlus } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "~/components/ui/popover";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "~/components/ui/dialog";
import { Label } from "~/components/ui/label";
import { Input } from "~/components/ui/input";
import { cn } from "~/lib/utils";
import { api, type RouterOutputs } from "~/trpc/react";
import { toast } from "sonner";

type SelectedGuest = RouterOutputs["guest"]["searchGuests"][number];

export function GuestCombobox({
  value,
  onChange,
}: {
  value: SelectedGuest | null;
  onChange: (guest: SelectedGuest) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const { data: results, isFetching } = api.guest.searchGuests.useQuery(
    { query: search },
    { enabled: search.trim().length > 1 },
  );

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={open}
              className="w-full justify-between font-normal"
            >
              {value ? `${value.firstName} ${value.lastName} — ${value.phone ?? "no phone"}` : "Select guest..."}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          }
        />
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search name, email, or phone..."
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              {search.trim().length > 1 && !isFetching && (
                <CommandEmpty>No guests found.</CommandEmpty>
              )}
              <CommandGroup>
                {results?.map((guest) => (
                  <CommandItem
                    key={guest.id}
                    value={guest.id}
                    onSelect={() => {
                      onChange(guest);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn("mr-2 h-4 w-4", value?.id === guest.id ? "opacity-100" : "opacity-0")}
                    />
                    {guest.firstName} {guest.lastName}
                    {guest.phone && (
                      <span className="text-muted-foreground ml-2 text-xs">{guest.phone}</span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
            <div className="border-t p-1">
              <Button
                variant="ghost"
                className="w-full justify-start gap-2"
                onClick={() => {
                  setOpen(false);
                  setQuickAddOpen(true);
                }}
              >
                <UserPlus className="h-4 w-4" />
                Add new guest
              </Button>
            </div>
          </Command>
        </PopoverContent>
      </Popover>

      <QuickAddGuestDialog
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        onCreated={(guest) => {
          onChange(guest);
          setQuickAddOpen(false);
        }}
      />
    </>
  );
}

function QuickAddGuestDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (guest: SelectedGuest) => void;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const createWalkin = api.guest.createWalkin.useMutation({
    onSuccess: (guest) => {
      toast.success("Guest added.");
      onCreated(guest);
      setFirstName("");
      setLastName("");
      setPhone("");
      setEmail("");
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Guest</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="firstName">First name</Label>
            <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lastName">Last name</Label>
            <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone (optional)</Label>
            <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email (optional)</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={!firstName || !lastName || createWalkin.isPending}
            onClick={() =>
              createWalkin.mutate({
                firstName,
                lastName,
                phone: phone || undefined,
                email: email || undefined,
              })
            }
          >
            Add Guest
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}