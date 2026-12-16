import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { uploadItemPhoto } from "@/lib/storage";
import { CONFIRM_BUTTON_CLASS } from "@/lib/ui";
import type { OtherGroup } from "@/hooks/use-other-groups";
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

const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;

interface OtherUnitModalProps {
  group: OtherGroup | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OtherUnitModal({
  group,
  open,
  onOpenChange,
}: OtherUnitModalProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("0");
  const [quantity, setQuantity] = useState("1");
  const [photos, setPhotos] = useState<File[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName("");
    setPrice("0");
    setQuantity("1");
    setPhotos([]);
    setFormError(null);
  }, [open, group?.id]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!group) throw new Error("Subtítulo no disponible");
      if (!name.trim()) throw new Error("Ingresa el texto de la unidad");
      if (!PRICE_PATTERN.test(price)) {
        throw new Error("Precio inválido (ej. 120.50)");
      }
      const qty = Number.parseInt(quantity, 10);
      if (!Number.isInteger(qty) || qty < 0) {
        throw new Error("La cantidad debe ser un entero ≥ 0");
      }

      const { data, error } = await supabase.rpc("create_other_unit", {
        p_group_id: group.id,
        p_name: name.trim(),
        p_price: Number(price),
        p_initial_quantity: qty,
      });
      if (error) throw error;
      if (!data) throw new Error("No se recibió el identificador de la unidad");

      if (photos.length > 0) {
        const paths = await Promise.all(
          photos.map((file) => uploadItemPhoto("items", file)),
        );
        const { error: updateError } = await supabase
          .from("items")
          .update({
            photo_path: paths[0] ?? null,
            photo_paths: paths,
          })
          .eq("id", data);
        if (updateError) throw updateError;
      }
    },
    onSuccess: () => {
      toast.success("Unidad agregada");
      void queryClient.invalidateQueries({ queryKey: ["other-groups"] });
      onOpenChange(false);
    },
    onError: (mutationError: Error) => {
      setFormError(mutationError.message);
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    mutation.mutate();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Agregar unidad</DialogTitle>
          <DialogDescription>{group?.name ?? ""}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="other-unit-name">Texto</Label>
            <Input
              id="other-unit-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Roja"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="other-unit-price">Precio (USD)</Label>
              <Input
                id="other-unit-price"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="other-unit-quantity">Cantidad</Label>
              <Input
                id="other-unit-quantity"
                type="number"
                step="1"
                min="0"
                inputMode="numeric"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </div>
          </div>

          <MultiPhotoInput
            files={photos}
            onChange={setPhotos}
            label="Imágenes (opcional)"
            id="other-unit-photos"
          />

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
              {mutation.isPending ? (
                <Loader2 className="animate-spin" />
              ) : null}
              Agregar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
