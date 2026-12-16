import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImageOff, Loader2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { uploadItemPhoto } from "@/lib/storage";
import { CONFIRM_BUTTON_CLASS } from "@/lib/ui";
import type { InventoryItemSummary } from "@/hooks/use-inventory-summary";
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

const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;

interface ExistingPhoto {
  path: string;
  url: string;
}

interface EditItemModalProps {
  item: InventoryItemSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditItemModal({ item, open, onOpenChange }: EditItemModalProps) {
  const queryClient = useQueryClient();

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [brand, setBrand] = useState("");
  const [costPrice, setCostPrice] = useState("0");
  const [price, setPrice] = useState("0");
  const [maxDiscount, setMaxDiscount] = useState("0");

  const [existingPhotos, setExistingPhotos] = useState<ExistingPhoto[]>([]);
  const [originalPaths, setOriginalPaths] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);

  useEffect(() => {
    if (!open || !item) return;
    let active = true;

    setLoading(true);
    setLoadError(null);
    setFormError(null);
    setExistingPhotos([]);
    setOriginalPaths([]);
    setNewFiles([]);

    void (async () => {
      const { data, error } = await supabase
        .from("items")
        .select("brand, price, cost_price, max_discount, photo_path, photo_paths")
        .eq("id", item.id)
        .single();

      if (!active) return;
      if (error) {
        setLoadError(error.message);
        setLoading(false);
        return;
      }

      setBrand(data.brand ?? "");
      setPrice(String(Number(data.price)));
      setCostPrice(String(Number(data.cost_price)));
      setMaxDiscount(String(Number(data.max_discount)));

      const paths: string[] = [];
      if (data.photo_path) paths.push(data.photo_path);
      for (const path of data.photo_paths ?? []) {
        if (!paths.includes(path)) paths.push(path);
      }
      setOriginalPaths(paths);

      if (paths.length > 0) {
        const { data: signed } = await supabase.storage
          .from("item-photos")
          .createSignedUrls(paths, 60 * 60);
        if (!active) return;
        const urlByPath = new Map<string, string>();
        for (const entry of signed ?? []) {
          if (entry.path && entry.signedUrl) {
            urlByPath.set(entry.path, entry.signedUrl);
          }
        }
        setExistingPhotos(
          paths.map((path) => ({ path, url: urlByPath.get(path) ?? "" })),
        );
      }

      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [open, item?.id]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!item) throw new Error("Elemento no disponible");

      if (item.category === "otro") {
        if (!PRICE_PATTERN.test(price)) {
          throw new Error("Precio inválido (ej. 120.50)");
        }
      } else if (
        !PRICE_PATTERN.test(costPrice) ||
        !PRICE_PATTERN.test(price) ||
        !PRICE_PATTERN.test(maxDiscount)
      ) {
        throw new Error("Revisa los precios (formato válido, ej. 120.50)");
      }

      const newPaths =
        newFiles.length > 0
          ? await Promise.all(
              newFiles.map((file) => uploadItemPhoto("items", file)),
            )
          : [];
      const keptPaths = existingPhotos.map((photo) => photo.path);
      const removedPaths = originalPaths.filter(
        (path) => !keptPaths.includes(path),
      );
      const finalPaths = [...keptPaths, ...newPaths];

      const updatePayload: {
        brand: string | null;
        price: number;
        cost_price?: number;
        max_discount?: number;
        photo_path: string | null;
        photo_paths: string[];
      } = {
        brand: brand.trim() || null,
        price: Number(price),
        photo_path: finalPaths[0] ?? null,
        photo_paths: finalPaths,
      };
      if (item.category !== "otro") {
        updatePayload.cost_price = Number(costPrice);
        updatePayload.max_discount = Number(maxDiscount);
      }

      const { error: updateError } = await supabase
        .from("items")
        .update(updatePayload)
        .eq("id", item.id);
      if (updateError) throw updateError;

      const deletable = removedPaths.filter((path) => path.startsWith("items/"));
      if (deletable.length > 0) {
        const { error: removeError } = await supabase.storage
          .from("item-photos")
          .remove(deletable);
        if (removeError) {
          toast.error("Guardado, pero no se pudieron borrar algunas imágenes", {
            description: removeError.message,
          });
        }
      }
    },
    onSuccess: () => {
      toast.success("Registro actualizado");
      void queryClient.invalidateQueries({ queryKey: ["inventory-summary"] });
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
    saveMutation.mutate();
  }

  function removeExistingPhoto(path: string) {
    setExistingPhotos((previous) =>
      previous.filter((photo) => photo.path !== path),
    );
  }

  const categoryLabel = item?.position
    ? POSITION_LABELS[item.position]
    : item?.material
      ? MATERIAL_LABELS[item.material]
      : null;

  const isOtherItem = item?.category === "otro";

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
      ? "Editar rin"
      : item?.category === "otro"
        ? "Editar unidad"
        : "Editar caucho";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{itemLabel}</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : loadError ? (
          <Alert variant="destructive">
            <AlertDescription>{loadError}</AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError ? (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="edit-brand">
                {isOtherItem ? "Texto" : "Marca"}
              </Label>
              <Input
                id="edit-brand"
                value={brand}
                onChange={(event) => setBrand(event.target.value)}
                placeholder={isOtherItem ? "Texto de la unidad" : "Sin marca"}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {!isOtherItem ? (
                <div className="space-y-2">
                  <Label htmlFor="edit-cost">Precio costo (USD)</Label>
                  <Input
                    id="edit-cost"
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    value={costPrice}
                    onChange={(event) => setCostPrice(event.target.value)}
                  />
                </div>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="edit-price">
                  {isOtherItem ? "Precio (USD)" : "Precio cliente (USD)"}
                </Label>
                <Input
                  id="edit-price"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                />
              </div>
              {!isOtherItem ? (
                <div className="space-y-2">
                  <Label htmlFor="edit-discount">Descuento máximo (USD)</Label>
                  <Input
                    id="edit-discount"
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    value={maxDiscount}
                    onChange={(event) => setMaxDiscount(event.target.value)}
                  />
                </div>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label>Fotos actuales</Label>
              {existingPhotos.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin fotos.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {existingPhotos.map((photo) => (
                    <div
                      key={photo.path}
                      className="relative overflow-hidden rounded-md border"
                    >
                      {photo.url ? (
                        <img
                          src={photo.url}
                          alt="Foto actual"
                          className="h-24 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-24 w-full items-center justify-center bg-muted text-muted-foreground">
                          <ImageOff className="size-5" />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeExistingPhoto(photo.path)}
                        className="absolute top-1 right-1 rounded-full bg-background/90 p-1 text-foreground shadow-sm transition-colors hover:bg-destructive hover:text-white"
                        aria-label="Eliminar foto"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <MultiPhotoInput
              files={newFiles}
              onChange={setNewFiles}
              label="Agregar imágenes (opcional)"
              id="edit-new-photos"
            />

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={saveMutation.isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className={CONFIRM_BUTTON_CLASS}
                disabled={saveMutation.isPending}
              >
                {saveMutation.isPending ? (
                  <Loader2 className="animate-spin" />
                ) : null}
                Guardar cambios
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
