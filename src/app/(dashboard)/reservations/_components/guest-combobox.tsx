"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronsUpDown, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  createWalkInGuestSchema,
  type CreateWalkInGuestInput,
} from "~/server/validations/guest-validation";
import { api, type RouterOutputs } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Label } from "~/components/ui/label";
import { Input } from "~/components/ui/input";
import { cn } from "~/lib/utils";

type SelectedGuest = RouterOutputs["guest"]["searchGuests"][number];

interface GuestComboboxProps {
  value: SelectedGuest | null;
  onChange: (guest: SelectedGuest) => void;
}

export function GuestCombobox({ value, onChange }: GuestComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const isSearchable = search.trim().length > 1;

  const { data: results, isFetching } = api.guest.searchGuests.useQuery(
    { query: search },
    { enabled: isSearchable },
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
              {value
                ? `${value.firstName} ${value.lastName} — ${value.phone ?? "no phone"}`
                : "Select guest..."}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          }
        />
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
          <Command shouldFilter={false}>
            <div className="relative">
              <CommandInput
                placeholder="Search name, email, or phone..."
                value={search}
                onValueChange={setSearch}
              />
              {isSearchable && isFetching && (
                <Loader2 className="text-muted-foreground absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 animate-spin" />
              )}
            </div>
            <CommandList>
              {isSearchable && isFetching && (
                <div className="text-muted-foreground flex items-center justify-center gap-2 py-6 text-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Searching...
                </div>
              )}
              {isSearchable &&
                !isFetching &&
                (!results || results.length === 0) && (
                  <CommandEmpty>No guests found.</CommandEmpty>
                )}
              {!isFetching && (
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
                        className={cn(
                          "mr-2 h-4 w-4",
                          value?.id === guest.id ? "opacity-100" : "opacity-0",
                        )}
                      />
                      {guest.firstName} {guest.lastName}
                      {guest.phone && (
                        <span className="text-muted-foreground ml-2 text-xs">
                          {guest.phone}
                        </span>
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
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
  const form = useForm<CreateWalkInGuestInput>({
    resolver: zodResolver(createWalkInGuestSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
    },
  });

  const createWalkin = api.guest.createWalkin.useMutation({
    onSuccess: (guest) => {
      toast.success("Guest added.");
      form.reset();
      onCreated(guest);
    },
    onError: (err) => toast.error(err.message),
  });

  function handleClose() {
    form.reset();
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => (o ? onOpenChange(o) : handleClose())}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add guest</DialogTitle>
          <DialogDescription>
            Create a guest record for a walk-in or phone booking.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit((values) => createWalkin.mutate(values))}
          className="flex flex-col gap-4"
        >
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                placeholder="Enter first name"
                {...form.register("firstName")}
                autoComplete="off"
              />
              {form.formState.errors.firstName && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.firstName.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                placeholder="Enter last name"
                {...form.register("lastName")}
                autoComplete="off"
              />
              {form.formState.errors.lastName && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.lastName.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter email"
              {...form.register("email")}
              autoComplete="off"
            />
            {form.formState.errors.email && (
              <p className="text-destructive text-sm">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              placeholder="Enter phone number"
              {...form.register("phone")}
              autoComplete="off"
            />
            {form.formState.errors.phone && (
              <p className="text-destructive text-sm">
                {form.formState.errors.phone.message}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={createWalkin.isPending}>
              {createWalkin.isPending ? "Creating…" : "Add guest"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
