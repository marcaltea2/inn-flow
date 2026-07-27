"use client";

import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { BedType } from "@prisma/client";
import {
  createRoomTypeSchema,
  type CreateRoomTypeFormInput,
} from "~/server/validations/room-type-validation";
import { api } from "~/trpc/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { Checkbox } from "~/components/ui/checkbox";
import { ScrollArea } from "~/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { formatString } from "~/lib/format-string";

export function RoomTypeCreateDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const { data: amenitiesData } = api.amenity.getAll.useQuery(
    { pageSize: 100 },
    { enabled: open },
  );

  const form = useForm<CreateRoomTypeFormInput>({
    resolver: zodResolver(createRoomTypeSchema),
    defaultValues: {
      name: "",
      description: "",
      maxAdults: undefined,
      maxChildren: 0,
      bedConfiguration: [{ bedType: BedType.QUEEN, quantity: 1 }],
      amenityIds: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "bedConfiguration",
  });

  const createMutation = api.roomType.create.useMutation({
    onSuccess: () => {
      toast.success("Room type created");
      form.reset();
      onOpenChange(false);
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  const selectedAmenityIds = form.watch("amenityIds") ?? [];

  function toggleAmenity(id: string, checked: boolean) {
    const current = form.getValues("amenityIds") ?? [];
    form.setValue(
      "amenityIds",
      checked ? [...current, id] : current.filter((a) => a !== id),
      { shouldValidate: true },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add room type</DialogTitle>
          <DialogDescription>
            Create a new room type that can be assigned to rooms.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit((values) =>
            createMutation.mutate(values),
          )}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              placeholder="e.g. Deluxe Suite"
              {...form.register("name")}
              autoComplete="off"
            />
            {form.formState.errors.name && (
              <p className="text-destructive text-sm">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="maxAdults">Max adults</Label>
              <Input
                id="maxAdults"
                type="number"
                min="1"
                {...form.register("maxAdults")}
              />
              {form.formState.errors.maxAdults && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.maxAdults.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="maxChildren">Max children</Label>
              <Input
                id="maxChildren"
                type="number"
                min="0"
                {...form.register("maxChildren")}
              />
              {form.formState.errors.maxChildren && (
                <p className="text-destructive text-sm">
                  {form.formState.errors.maxChildren.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Optional description"
              {...form.register("description")}
            />
            {form.formState.errors.description && (
              <p className="text-destructive text-sm">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label>Bed configuration</Label>
            {fields.map((field, index) => (
              <div key={field.id} className="flex items-center gap-2">
                <Select
                  value={form.watch(`bedConfiguration.${index}.bedType`)}
                  onValueChange={(v) => {
                    if (v)
                      form.setValue(`bedConfiguration.${index}.bedType`, v, {
                        shouldValidate: true,
                      });
                  }}
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(BedType).map((bt) => (
                      <SelectItem key={bt} value={bt}>
                        {formatString(bt)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  min="1"
                  max="10"
                  className="w-20"
                  {...form.register(`bedConfiguration.${index}.quantity`)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={fields.length === 1}
                  onClick={() => remove(index)}
                >
                  <Trash2 className="text-destructive size-4" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => append({ bedType: BedType.QUEEN, quantity: 1 })}
            >
              <Plus className="size-4" />
              Add bed
            </Button>
            {form.formState.errors.bedConfiguration && (
              <p className="text-destructive text-sm">
                {form.formState.errors.bedConfiguration.message ??
                  form.formState.errors.bedConfiguration.root?.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Amenities</Label>
            <ScrollArea className="h-40 rounded-md border p-2">
              <div className="flex flex-col gap-2">
                {amenitiesData?.amenities.map((amenity) => (
                  <div key={amenity.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`amenity-${amenity.id}`}
                      checked={selectedAmenityIds.includes(amenity.id)}
                      onCheckedChange={(checked) =>
                        toggleAmenity(amenity.id, checked === true)
                      }
                    />
                    <label
                      htmlFor={`amenity-${amenity.id}`}
                      className="text-sm"
                    >
                      {amenity.name}
                    </label>
                  </div>
                ))}
              </div>
            </ScrollArea>
            {form.formState.errors.amenityIds && (
              <p className="text-destructive text-sm">
                {form.formState.errors.amenityIds.message}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating…" : "Create room type"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
