import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { uploadItemPhoto } from "@/lib/storage";
import { CONFIRM_BUTTON_CLASS } from "@/lib/ui";
import {
  getAllowedPositionsForSize,
  getDefaultPositionForSize,
  isNonPositionalTireSize,
  isSpecialTrailerSize,
} from "@/lib/tire-positions";
import { getTirePriceDefaults } from "@/lib/tire-price-defaults";
import { useTireSizes } from "@/hooks/use-tire-sizes";
import type { Json } from "@/types/db";
import { MultiPhotoInput } from "@/components/multi-photo-input";
import { OptionButtons } from "@/components/option-buttons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const POSITION_LABELS = {
  steer: "Steer",
  drive: "Drive",
  trailer: "Trailer",
  ap: "AP",
} as const;

type PositionValue = keyof typeof POSITION_LABELS;
type ConditionValue = "nuevo" | "usado";

const POSITION_OPTIONS: { value: PositionValue; label: string }[] = (
  Object.keys(POSITION_LABELS) as PositionValue[]
).map((value) => ({ value, label: POSITION_LABELS[value] }));

const CONDITION_OPTIONS: { value: ConditionValue; label: string }[] = [
  { value: "nuevo", label: "Nuevo" },
  { value: "usado", label: "Usado" },
];

const pricePattern = /^\d+(\.\d{1,2})?$/;

const tireSchema = z.object({
  sizeId: z.string().min(1, "Selecciona el tamaño"),
  position: z.enum(["steer", "drive", "trailer", "ap"]),
  condition: z.enum(["nuevo", "usado"]),
  brand: z.string().max(120, "Máximo 120 caracteres"),
  quantity: z.string().regex(/^\d+$/, "Debe ser un entero ≥ 0"),
  costPrice: z.string().regex(pricePattern, "Precio inválido (ej. 120.50)"),
  price: z.string().regex(pricePattern, "Precio inválido (ej. 120.50)"),
  maxDiscount: z.string().regex(pricePattern, "Monto inválido (ej. 250.00)"),
});

type TireFormValues = z.infer<typeof tireSchema>;

export default function CreateTirePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {
    data: sizes,
    isLoading: sizesLoading,
    error: sizesError,
  } = useTireSizes();
  const [photos, setPhotos] = useState<File[]>([]);

  const form = useForm<TireFormValues>({
    resolver: zodResolver(tireSchema),
    defaultValues: {
      sizeId: "",
      position: "drive",
      condition: "nuevo",
      brand: "",
      quantity: "1",
      costPrice: "0",
      price: "0",
      maxDiscount: "0",
    },
  });

  const sizeId = form.watch("sizeId");
  const selectedSize = (sizes ?? []).find((size) => size.id === sizeId);
  const defaultPosition = getDefaultPositionForSize(selectedSize?.label);
  const nonPositional = isNonPositionalTireSize(selectedSize?.label);
  const specialTrailer = isSpecialTrailerSize(selectedSize?.label);
  const allowedPositions = getAllowedPositionsForSize(selectedSize?.label);
  const positionOptions = allowedPositions
    ? POSITION_OPTIONS.filter((option) =>
        allowedPositions.includes(option.value),
      )
    : POSITION_OPTIONS;
  const positionGridClass =
    positionOptions.length <= 2
      ? "grid-cols-2"
      : positionOptions.length === 3
        ? "grid-cols-3"
        : "grid-cols-2 sm:grid-cols-4";
  const position = form.watch("position");
  const isSteer = position === "steer";
  const condition = form.watch("condition");
  const brand = form.watch("brand");

  const priceDefaults = getTirePriceDefaults({
    sizeLabel: selectedSize?.label,
    position,
    condition,
    brand,
  });
  const selectionKey = [
    selectedSize?.label ?? "",
    position,
    condition,
    brand.trim().toLowerCase(),
  ].join("|");

  useEffect(() => {
    if (defaultPosition) {
      form.setValue("position", defaultPosition, { shouldValidate: true });
    }
  }, [defaultPosition, form]);

  useEffect(() => {
    if (isSteer) form.setValue("condition", "nuevo");
  }, [isSteer, form]);

  useEffect(() => {
    if (!priceDefaults) return;
    form.setValue("price", String(priceDefaults.price));
    form.setValue("maxDiscount", String(priceDefaults.maxDiscount));
  }, [selectionKey, form]);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = form;

  async function onSubmit(values: TireFormValues) {
    const qty = Number.parseInt(values.quantity, 10);
    const isUsed = values.condition === "usado";
    const units: Json = Array.from({ length: isUsed ? qty : 0 }, () => ({}));

    const { data, error } = await supabase.rpc("create_tire_entry", {
      p_size_id: values.sizeId,
      p_position: values.position,
      p_condition: values.condition,
      p_brand: values.brand.trim() || undefined,
      p_price: Number(values.price),
      p_cost_price: Number(values.costPrice),
      p_max_discount: Number(values.maxDiscount),
      p_initial_quantity: isUsed ? 0 : qty,
      p_units: units,
    });

    if (error) {
      toast.error("No se pudo registrar el caucho", {
        description: error.message,
      });
      return;
    }

    const result = data as { item_id?: string; created?: boolean } | null;
    const itemId = result?.item_id;
    const created = result?.created ?? false;

    if (!itemId) {
      toast.error("No se recibió el identificador del caucho");
      return;
    }

    if (photos.length > 0) {
      try {
        const paths = await Promise.all(
          photos.map((file) => uploadItemPhoto("items", file)),
        );
        const { data: existing, error: fetchError } = await supabase
          .from("items")
          .select("photo_path, photo_paths")
          .eq("id", itemId)
          .single();
        if (fetchError) throw fetchError;

        const basePaths: string[] = [];
        if (existing.photo_path) basePaths.push(existing.photo_path);
        for (const path of existing.photo_paths ?? []) {
          if (!basePaths.includes(path)) basePaths.push(path);
        }
        const finalPaths = [...basePaths, ...paths];

        const { error: updateError } = await supabase
          .from("items")
          .update({
            photo_path: finalPaths[0] ?? null,
            photo_paths: finalPaths,
          })
          .eq("id", itemId);
        if (updateError) throw updateError;
      } catch (uploadError) {
        toast.error(
          "El caucho se registró, pero no se pudieron subir las imágenes",
          { description: (uploadError as Error).message },
        );
        queryClient.invalidateQueries({ queryKey: ["inventory-summary"] });
        navigate("/");
        return;
      }
    }

    toast.success(
      created ? "Caucho creado" : "Cantidad sumada al caucho existente",
    );
    queryClient.invalidateQueries({ queryKey: ["inventory-summary"] });
    navigate("/");
  }

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/">
            <ArrowLeft />
            Volver
          </Link>
        </Button>
      </div>

      <div>
        <h1 className="text-xl font-semibold">Crear caucho</h1>
        <p className="text-sm text-muted-foreground">
          Registra una nueva variante de caucho en el catálogo.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos del caucho</CardTitle>
          <CardDescription>
            Registra la variante y su stock inicial.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {sizesError ? (
              <Alert variant="destructive">
                <AlertDescription>
                  No se pudieron cargar los tamaños:{" "}
                  {(sizesError as Error).message}
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sizeId">Tamaño</Label>
                <Controller
                  control={control}
                  name="sizeId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={sizesLoading}
                    >
                      <SelectTrigger
                        id="sizeId"
                        className="w-full"
                        aria-invalid={errors.sizeId ? true : undefined}
                      >
                        <SelectValue
                          placeholder={
                            sizesLoading ? "Cargando..." : "Selecciona un tamaño"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {(sizes ?? []).map((size) => (
                          <SelectItem key={size.id} value={size.id}>
                            {size.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.sizeId ? (
                  <p className="text-xs text-destructive">
                    {errors.sizeId.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label>Posición</Label>
                {nonPositional ? (
                  <div className="rounded-md border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
                    {specialTrailer
                      ? "Los cauchos ST son de trailer (no se dividen por posición)."
                      : "Los cauchos LT son de pickup (no se dividen por posición)."}
                  </div>
                ) : (
                  <>
                    <Controller
                      control={control}
                      name="position"
                      render={({ field }) => (
                        <OptionButtons
                          value={field.value}
                          onChange={field.onChange}
                          options={positionOptions}
                          className={positionGridClass}
                        />
                      )}
                    />
                    {defaultPosition ? (
                      <p className="text-xs text-muted-foreground">
                        Este tamaño usa posición{" "}
                        {POSITION_LABELS[defaultPosition]} por defecto.
                      </p>
                    ) : null}
                  </>
                )}
              </div>

              <div className="space-y-2">
                <Label>Condición</Label>
                <Controller
                  control={control}
                  name="condition"
                  render={({ field }) => (
                    <OptionButtons
                      value={field.value}
                      onChange={field.onChange}
                      options={CONDITION_OPTIONS}
                      disabledValues={isSteer ? ["usado"] : undefined}
                      className="grid-cols-2"
                    />
                  )}
                />
                {isSteer ? (
                  <p className="text-xs text-muted-foreground">
                    Los cauchos Steer siempre son nuevos.
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="brand">Marca (opcional)</Label>
                <Input
                  id="brand"
                  placeholder="Ej. Michelin"
                  aria-invalid={errors.brand ? true : undefined}
                  {...register("brand")}
                />
                {errors.brand ? (
                  <p className="text-xs text-destructive">
                    {errors.brand.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Cantidad</Label>
                <Input
                  id="quantity"
                  type="number"
                  step="1"
                  min="0"
                  inputMode="numeric"
                  aria-invalid={errors.quantity ? true : undefined}
                  {...register("quantity")}
                />
                {errors.quantity ? (
                  <p className="text-xs text-destructive">
                    {errors.quantity.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="costPrice">Precio costo (USD)</Label>
                <Input
                  id="costPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  aria-invalid={errors.costPrice ? true : undefined}
                  {...register("costPrice")}
                />
                {errors.costPrice ? (
                  <p className="text-xs text-destructive">
                    {errors.costPrice.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="price">Precio cliente (USD)</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  aria-invalid={errors.price ? true : undefined}
                  {...register("price")}
                />
                {errors.price ? (
                  <p className="text-xs text-destructive">
                    {errors.price.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxDiscount">Descuento máximo (USD)</Label>
                <Input
                  id="maxDiscount"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  aria-invalid={errors.maxDiscount ? true : undefined}
                  {...register("maxDiscount")}
                />
                {errors.maxDiscount ? (
                  <p className="text-xs text-destructive">
                    {errors.maxDiscount.message}
                  </p>
                ) : null}
              </div>
            </div>

            <MultiPhotoInput
              files={photos}
              onChange={setPhotos}
              label="Imágenes del caucho (opcional)"
              id="tire-photos"
            />

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                className={CONFIRM_BUTTON_CLASS}
                disabled={isSubmitting}
              >
                {isSubmitting ? <Loader2 className="animate-spin" /> : null}
                Crear caucho
              </Button>
              <Button type="button" variant="outline" size="lg" asChild>
                <Link to="/">Cancelar</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
