import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { uploadItemPhoto } from "@/lib/storage";
import { CONFIRM_BUTTON_CLASS } from "@/lib/ui";
import type { InventoryItemSummary } from "@/hooks/use-inventory-summary";
import type { Json } from "@/types/db";
import { MultiPhotoInput } from "@/components/multi-photo-input";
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

interface EntryModalProps {
  item: InventoryItemSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EntryModal({ item, open, onOpenChange }: EntryModalProps) {
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuantity("1");
    setNote("");
    setFiles([]);
    setFormError(null);
  }, [open, item?.id]);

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
          item.brand || "Sin marca",
          item.condition === "nuevo" ? "Nuevo" : "Usado",
        ]
          .filter(Boolean)
          .join(" · ")
    : "";

  const parsedQuantity = Number.parseInt(quantity, 10);
  const stockAfter =
    item && Number.isInteger(parsedQuantity) && parsedQuantity > 0
      ? item.stock + parsedQuantity
      : (item?.stock ?? 0);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!item) throw new Error("Caucho no disponible");

      const qty = Number.parseInt(quantity, 10);
      if (!Number.isInteger(qty) || qty < 1) {
        throw new Error("La cantidad debe ser un entero mayor a 0");
      }

      if (item.trackUnits) {
        const paths =
          files.length > 0
            ? await Promise.all(
                files.map((file) => uploadItemPhoto("units", file)),
              )
            : [];
        const units: Json = Array.from({ length: qty }, (_, index) => ({
          photo_path: paths[index] ?? null,
          serial: null,
          notes: note.trim() || null,
        }));
        const { error } = await supabase.rpc("add_item_units", {
          p_item_id: item.id,
          p_units: units,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.rpc("register_movement", {
          p_item_id: item.id,
          p_movement_type: "entrada",
          p_quantity: qty,
          p_note: note.trim() || undefined,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Entrada registrada");
      void queryClient.invalidateQueries({ queryKey: ["inventory-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["other-groups"] });
      onOpenChange(false);
    },
    onError: (mutationError: Error) => {
      toast.error("No se pudo registrar la entrada", {
        description: mutationError.message,
      });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const qty = Number.parseInt(quantity, 10);
    if (!Number.isInteger(qty) || qty < 1) {
      setFormError("La cantidad debe ser un entero mayor a 0");
      return;
    }
    setFormError(null);
    mutation.mutate();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Aumentar cantidad</DialogTitle>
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

          <div className="space-y-2">
            <Label htmlFor="entry-quantity">Cantidad entrante</Label>
            <Input
              id="entry-quantity"
              type="number"
              min={1}
              step={1}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
            <p className="text-sm text-muted-foreground">
              Stock total después de esta entrada:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {stockAfter}
              </span>
            </p>
          </div>

          {item?.trackUnits ? (
            <MultiPhotoInput
              files={files}
              onChange={setFiles}
              label="Fotos de las unidades (opcional)"
              id="entry-photos"
            />
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="entry-note">Nota (opcional)</Label>
            <Textarea
              id="entry-note"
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
              disabled={mutation.isPending}
            >
              {mutation.isPending ? <Loader2 className="animate-spin" /> : null}
              Registrar entrada
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
