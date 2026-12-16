import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImageOff, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { CONFIRM_BUTTON_CLASS } from "@/lib/ui";
import type { InventoryItemSummary } from "@/hooks/use-inventory-summary";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const POSITION_LABELS = {
  steer: "Steer",
  drive: "Drive",
  trailer: "Trailer",
  ap: "AP",
} as const;

const MATERIAL_LABELS = {
  hierro: "Hierro",
  aluminio: "Aluminio",
} as const;

interface SalidaModalProps {
  item: InventoryItemSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SalidaModal({ item, open, onOpenChange }: SalidaModalProps) {
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [selectedUnitId, setSelectedUnitId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const unitsQuery = useQuery({
    queryKey: ["item-units", item?.id],
    enabled: open && !!item && item.trackUnits,
    queryFn: async () => {
      if (!item) return [];
      const { data, error } = await supabase
        .from("units")
        .select("id, photo_path, serial, notes, created_at")
        .eq("item_id", item.id)
        .eq("status", "disponible")
        .order("created_at", { ascending: true });
      if (error) throw error;

      const rows = data ?? [];
      const paths = rows
        .map((row) => row.photo_path)
        .filter((path): path is string => Boolean(path));
      const urlByPath = new Map<string, string>();
      if (paths.length > 0) {
        const { data: signed } = await supabase.storage
          .from("item-photos")
          .createSignedUrls(paths, 60 * 60);
        for (const entry of signed ?? []) {
          if (entry.path && entry.signedUrl) {
            urlByPath.set(entry.path, entry.signedUrl);
          }
        }
      }

      return rows.map((row) => ({
        ...row,
        photoUrl: row.photo_path ? (urlByPath.get(row.photo_path) ?? null) : null,
      }));
    },
  });

  useEffect(() => {
    if (!open) return;
    setQuantity("1");
    setNote("");
    setFormError(null);
    setSelectedUnitId("");
  }, [open, item?.id]);

  useEffect(() => {
    if (!item?.trackUnits) return;
    const units = unitsQuery.data ?? [];
    if (units.length === 0) {
      setSelectedUnitId("");
      return;
    }
    setSelectedUnitId((previous) =>
      previous && units.some((unit) => unit.id === previous)
        ? previous
        : units[0].id,
    );
  }, [item?.trackUnits, unitsQuery.data]);

  const parsedQuantity = Number.parseInt(quantity, 10);
  const stockAfter = item
    ? item.trackUnits
      ? item.stock - (selectedUnitId ? 1 : 0)
      : item.stock -
        (Number.isInteger(parsedQuantity) && parsedQuantity > 0
          ? parsedQuantity
          : 0)
    : 0;

  const mutation = useMutation({
    mutationFn: async () => {
      if (!item) throw new Error("Elemento no disponible");

      if (item.trackUnits) {
        if (!selectedUnitId) throw new Error("Selecciona una unidad");
        const { error } = await supabase.rpc("register_movement", {
          p_item_id: item.id,
          p_movement_type: "salida",
          p_quantity: 1,
          p_note: note.trim() || undefined,
          p_unit_id: selectedUnitId,
        });
        if (error) throw error;
      } else {
        if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
          throw new Error("La cantidad debe ser un entero mayor a 0");
        }
        if (parsedQuantity > item.stock) {
          throw new Error("La cantidad supera el stock disponible");
        }
        const { error } = await supabase.rpc("register_movement", {
          p_item_id: item.id,
          p_movement_type: "salida",
          p_quantity: parsedQuantity,
          p_note: note.trim() || undefined,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Salida registrada");
      void queryClient.invalidateQueries({ queryKey: ["inventory-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["other-groups"] });
      void queryClient.invalidateQueries({
        queryKey: ["item-units", item?.id],
      });
      onOpenChange(false);
    },
    onError: (mutationError: Error) => {
      setFormError(mutationError.message);
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (!item) return;

    if (!item.trackUnits) {
      if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
        setFormError("La cantidad debe ser un entero mayor a 0");
        return;
      }
      if (parsedQuantity > item.stock) {
        setFormError("La cantidad supera el stock disponible");
        return;
      }
    }

    mutation.mutate();
  }

  const categoryLabel = item?.position
    ? POSITION_LABELS[item.position]
    : item?.material
      ? MATERIAL_LABELS[item.material]
      : null;

  const itemLabel = item
    ? item.category === "otro"
      ? [item.sizeLabel, item.brand || "Sin texto"].join(" · ")
      : [
          item.sizeLabel,
          categoryLabel,
          item.condition === "nuevo" ? "Nuevo" : "Usado",
          item.brand || "Sin marca",
        ]
          .filter(Boolean)
          .join(" · ")
    : "";

  const title =
    item?.category === "rin"
      ? "Salida de rin"
      : item?.category === "otro"
        ? "Salida de unidad"
        : "Salida de caucho";

  const units = unitsQuery.data ?? [];
  const canSubmit = item
    ? item.trackUnits
      ? units.length > 0 && !unitsQuery.isLoading
      : item.stock > 0
    : false;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{itemLabel}</DialogDescription>
        </DialogHeader>

        {item ? (
          <div className="flex items-center justify-between rounded-md border bg-muted/50 px-3 py-2">
            <span className="text-base font-semibold">Stock actual:</span>
            <span className="text-xl font-bold tabular-nums">{item.stock}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          {item && item.trackUnits ? (
            <div className="space-y-2">
              <Label>Unidad a dar salida</Label>
              {unitsQuery.isLoading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
              ) : unitsQuery.error ? (
                <Alert variant="destructive">
                  <AlertDescription>
                    {(unitsQuery.error as Error).message}
                  </AlertDescription>
                </Alert>
              ) : units.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No hay unidades disponibles.
                </p>
              ) : (
                <div className="max-h-56 space-y-2 overflow-y-auto">
                  {units.map((unit, index) => {
                    const selected = selectedUnitId === unit.id;
                    return (
                      <button
                        key={unit.id}
                        type="button"
                        onClick={() => setSelectedUnitId(unit.id)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors",
                          selected
                            ? "border-primary bg-primary/5"
                            : "hover:bg-muted/50",
                        )}
                      >
                        {unit.photoUrl ? (
                          <img
                            src={unit.photoUrl}
                            alt=""
                            className="size-10 shrink-0 rounded object-cover"
                          />
                        ) : (
                          <div className="flex size-10 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
                            <ImageOff className="size-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-medium">
                            Unidad #{index + 1}
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {[unit.serial, unit.notes]
                              .filter(Boolean)
                              .join(" · ") || "Sin serie"}
                          </div>
                        </div>
                        <span
                          className={cn(
                            "size-4 shrink-0 rounded-full border",
                            selected && "border-primary bg-primary",
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="salida-quantity">Cantidad saliente</Label>
              <Input
                id="salida-quantity"
                type="number"
                min={1}
                step={1}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </div>
          )}

          <p className="text-sm text-muted-foreground">
            Stock después de la salida:{" "}
            <span
              className={cn(
                "font-semibold tabular-nums",
                stockAfter < 0 ? "text-red-500" : "text-foreground",
              )}
            >
              {stockAfter}
            </span>
          </p>

          <div className="space-y-2">
            <Label htmlFor="salida-note">Nota (opcional)</Label>
            <Textarea
              id="salida-note"
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className={CONFIRM_BUTTON_CLASS}
              disabled={!canSubmit || mutation.isPending}
            >
              {mutation.isPending ? (
                <Loader2 className="animate-spin" />
              ) : null}
              Registrar salida
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
