import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { validateImage } from "@/lib/storage";
import { Button } from "@/components/ui/button";

interface MultiPhotoInputProps {
  files: File[];
  onChange: (files: File[]) => void;
  label?: string;
  id?: string;
}

export function MultiPhotoInput({
  files,
  onChange,
  label = "Imágenes (opcional)",
  id = "multi-photo-input",
}: MultiPhotoInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<{ file: File; url: string }[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const items = files.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setPreviews(items);
    return () => {
      for (const item of items) URL.revokeObjectURL(item.url);
    };
  }, [files]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    if (selected.length === 0) return;

    const next: File[] = [...files];
    let firstError: string | null = null;
    for (const file of selected) {
      const validationError = validateImage(file);
      if (validationError) {
        if (!firstError) firstError = validationError;
        continue;
      }
      next.push(file);
    }

    setError(firstError);
    onChange(next);
    event.target.value = "";
  }

  function removeAt(index: number) {
    onChange(files.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm leading-none font-medium">
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        className="hidden"
        onChange={handleChange}
      />

      {previews.length > 0 ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {previews.map((preview, index) => (
            <div
              key={`${preview.file.name}-${preview.file.lastModified}-${index}`}
              className="relative overflow-hidden rounded-md border"
            >
              <img
                src={preview.url}
                alt={preview.file.name}
                className="size-24 w-full object-cover"
              />
              <button
                type="button"
                onClick={() => removeAt(index)}
                className="absolute top-1 right-1 rounded-full bg-background/90 p-1 text-foreground shadow-sm transition-colors hover:bg-destructive hover:text-white"
                aria-label={`Quitar imagen ${index + 1}`}
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <Button
        type="button"
        variant="outline"
        onClick={() => inputRef.current?.click()}
      >
        <ImagePlus />
        {previews.length > 0 ? "Agregar más imágenes" : "Seleccionar imágenes"}
      </Button>

      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
