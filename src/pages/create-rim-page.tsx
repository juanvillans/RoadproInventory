import { useState } from "react";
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
import { useRimSizes } from "@/hooks/use-rim-sizes";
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

type MaterialValue = "hierro" | "aluminio";
type ConditionValue = "nuevo" | "usado";

const MATERIAL_OPTIONS: { value: MaterialValue; label: string }[] = [
  { value: "hierro", label: "Hierro" },
  { value: "aluminio", label: "Aluminio" },
];

const CONDITION_OPTIONS: { value: ConditionValue; label: string }[] = [
  { value: "nuevo", label: "Nuevo" },
  { value: "usado", label: "Usado" },
];

const pricePattern = /^\d+(\.\d{1,2})?$/;

const rimSchema = z.object({
  sizeId: z.string().min(1, "Selecciona el tamaño"),
  material: z.enum(["hierro", "aluminio"]),
  holes: z
    .string()
    .regex(/^\d+$/, "Debe ser un entero ≥ 1")
    .refine((value) => Number(value) >= 1, "Debe ser al menos 1"),
  condition: z.enum(["nuevo", "usado"]),
  quantity: z.string().regex(/^\d+$/, "Debe ser un entero ≥ 0"),
  costPrice: z.string().regex(pricePattern, "Precio inválido (ej. 120.50)"),
  price: z.string().regex(pricePattern, "Precio inválido (ej. 120.50)"),
  maxDiscount: z.string().regex(pricePattern, "Monto inválido (ej. 250.00)"),
});

type RimFormValues = z.infer<typeof rimSchema>;

export default function CreateRimPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {
    data: sizes,
    isLoading: sizesLoading,
    error: sizesError,
  } = useRimSizes();
  const [photos, setPhotos] = useState<File[]>([]);

  const form = useForm<RimFormValues>({
    resolver: zodResolver(rimSchema),
    defaultValues: {
      sizeId: "",
      material: "hierro",
      holes: "10",
      condition: "nuevo",
      quantity: "1",
      costPrice: "0",
      price: "0",
      maxDiscount: "0",
    },
  });

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = form;

  async function onSubmit(values: RimFormValues) {
    const qty = Number.parseInt(values.quantity, 10);
    const isUsed = values.condition === "usado";
    const units: Json = Array.from({ length: isUsed ? qty : 0 }, () => ({}));

    const { data, error } = await supabase.rpc("create_rim_entry", {
      p_size_id: values.sizeId,
      p_material: values.material,
      p_holes: Number.parseInt(values.holes, 10),
      p_condition: values.condition,
      p_price: Number(values.price),
      p_cost_price: Number(values.costPrice),
      p_max_discount: Number(values.maxDiscount),
      p_initial_quantity: isUsed ? 0 : qty,
      p_units: units,
    });

    if (error) {
      toast.error("No se pudo registrar el rin", {
        description: error.message,
      });
      return;
    }

    const result = data as { item_id?: string; created?: boolean } | null;
    const itemId = result?.item_id;
    const created = result?.created ?? false;

    if (!itemId) {
      toast.error("No se recibió el identificador del rin");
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
          "El rin se registró, pero no se pudieron subir las imágenes",
          { description: (uploadError as Error).message },
        );
        queryClient.invalidateQueries({ queryKey: ["inventory-summary"] });
        navigate("/");
        return;
      }
    }

    toast.success(
      created ? "Rin creado" : "Cantidad sumada al rin existente",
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
        <h1 className="text-xl font-semibold">Crear rin</h1>
        <p className="text-sm text-muted-foreground">
          Registra una nueva variante de rin en el catálogo.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos del rin</CardTitle>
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
                <Label>Material</Label>
                <Controller
                  control={control}
                  name="material"
                  render={({ field }) => (
                    <OptionButtons
                      value={field.value}
                      onChange={field.onChange}
                      options={MATERIAL_OPTIONS}
                      className="grid-cols-2"
                    />
                  )}
                />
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
                      className="grid-cols-2"
                    />
                  )}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="holes">Huecos</Label>
                <Input
                  id="holes"
                  type="number"
                  step="1"
                  min="1"
                  inputMode="numeric"
                  aria-invalid={errors.holes ? true : undefined}
                  {...register("holes")}
                />
                {errors.holes ? (
                  <p className="text-xs text-destructive">
                    {errors.holes.message}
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
              label="Imágenes del rin (opcional)"
              id="rim-photos"
            />

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                className={CONFIRM_BUTTON_CLASS}
                disabled={isSubmitting}
              >
                {isSubmitting ? <Loader2 className="animate-spin" /> : null}
                Crear rin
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
