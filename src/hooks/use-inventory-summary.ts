import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type {
  ItemCategory,
  ItemCondition,
  RimMaterial,
  TirePosition,
} from "@/types/app";

export interface InventoryItemSummary {
  id: string;
  category: ItemCategory;
  brand: string | null;
  price: number;
  stock: number;
  photoUrls: string[];
  condition: ItemCondition;
  position?: TirePosition;
  material?: RimMaterial;
  holes?: number;
  sizeLabel: string;
  trackUnits: boolean;
}

export interface TireSizeGroup {
  sizeId: string;
  label: string;
  sortOrder: number;
  total: number;
  positions: Record<TirePosition, number>;
  positionConditions: Record<TirePosition, Record<ItemCondition, number>>;
  items: InventoryItemSummary[];
}

export interface RimSizeGroup {
  sizeId: string;
  label: string;
  sortOrder: number;
  total: number;
  materials: Record<RimMaterial, number>;
  materialConditions: Record<RimMaterial, Record<ItemCondition, number>>;
  items: InventoryItemSummary[];
}

export interface InventorySummary {
  tires: TireSizeGroup[];
  rims: RimSizeGroup[];
}

export const TIRE_POSITIONS: TirePosition[] = ["steer", "drive", "trailer", "ap"];
export const CONDITIONS: ItemCondition[] = ["nuevo", "usado"];
export const RIM_MATERIALS: RimMaterial[] = ["hierro", "aluminio"];

function emptyTirePositions(): Record<TirePosition, number> {
  return { steer: 0, drive: 0, trailer: 0, ap: 0 };
}

function emptyRimMaterials(): Record<RimMaterial, number> {
  return { hierro: 0, aluminio: 0 };
}

function emptyPositionConditions(): Record<
  TirePosition,
  Record<ItemCondition, number>
> {
  return {
    steer: { nuevo: 0, usado: 0 },
    drive: { nuevo: 0, usado: 0 },
    trailer: { nuevo: 0, usado: 0 },
    ap: { nuevo: 0, usado: 0 },
  };
}

function emptyMaterialConditions(): Record<
  RimMaterial,
  Record<ItemCondition, number>
> {
  return {
    hierro: { nuevo: 0, usado: 0 },
    aluminio: { nuevo: 0, usado: 0 },
  };
}

function sortItems(a: InventoryItemSummary, b: InventoryItemSummary) {
  const brandA = (a.brand ?? "").toLocaleLowerCase();
  const brandB = (b.brand ?? "").toLocaleLowerCase();
  if (brandA && !brandB) return -1;
  if (!brandA && brandB) return 1;
  return brandA.localeCompare(brandB) || a.price - b.price;
}

async function fetchInventorySummary(): Promise<InventorySummary> {
  const [
    itemsRes,
    tireDetailsRes,
    rimDetailsRes,
    tireSizesRes,
    rimSizesRes,
    unitsRes,
  ] = await Promise.all([
    supabase
      .from("items")
      .select("id, category, brand, price, quantity, track_units, photo_path, photo_paths")
      .eq("is_active", true),
    supabase.from("tire_details").select("item_id, size_id, position, condition"),
    supabase
      .from("rim_details")
      .select("item_id, size_id, material, holes, condition"),
    supabase.from("tire_sizes").select("id, label, sort_order"),
    supabase.from("rim_sizes").select("id, label, sort_order"),
    supabase.from("units").select("item_id, status, photo_path"),
  ]);

  const firstError =
    itemsRes.error ??
    tireDetailsRes.error ??
    rimDetailsRes.error ??
    tireSizesRes.error ??
    rimSizesRes.error ??
    unitsRes.error;
  if (firstError) throw firstError;

  const items = itemsRes.data ?? [];
  const tireDetails = tireDetailsRes.data ?? [];
  const rimDetails = rimDetailsRes.data ?? [];
  const tireSizes = tireSizesRes.data ?? [];
  const rimSizes = rimSizesRes.data ?? [];
  const units = unitsRes.data ?? [];

  const availableUnits = new Map<string, number>();
  const unitPhotosByItem = new Map<string, string[]>();

  for (const unit of units) {
    if (unit.status === "disponible") {
      availableUnits.set(
        unit.item_id,
        (availableUnits.get(unit.item_id) ?? 0) + 1,
      );
    }
    if (unit.photo_path) {
      const list = unitPhotosByItem.get(unit.item_id);
      if (list) list.push(unit.photo_path);
      else unitPhotosByItem.set(unit.item_id, [unit.photo_path]);
    }
  }

  const itemsById = new Map(items.map((item) => [item.id, item]));
  const tireSizeById = new Map(tireSizes.map((size) => [size.id, size]));
  const rimSizeById = new Map(rimSizes.map((size) => [size.id, size]));

  const itemPhotoPaths = new Map<string, string[]>();
  const photoPaths = new Set<string>();

  for (const item of items) {
    const paths: string[] = [];
    const addPath = (path: string | null | undefined) => {
      if (path && !paths.includes(path)) {
        paths.push(path);
        photoPaths.add(path);
      }
    };
    addPath(item.photo_path);
    for (const path of item.photo_paths ?? []) addPath(path);
    for (const path of unitPhotosByItem.get(item.id) ?? []) addPath(path);
    if (paths.length > 0) itemPhotoPaths.set(item.id, paths);
  }

  const photoUrlByPath = new Map<string, string>();
  if (photoPaths.size > 0) {
    const { data: signed, error: signedError } = await supabase.storage
      .from("item-photos")
      .createSignedUrls(Array.from(photoPaths), 60 * 60);
    if (signedError) throw signedError;
    for (const entry of signed ?? []) {
      if (entry.path && entry.signedUrl) {
        photoUrlByPath.set(entry.path, entry.signedUrl);
      }
    }
  }

  const stockFor = (itemId: string, trackUnits: boolean, quantity: number) =>
    trackUnits ? (availableUnits.get(itemId) ?? 0) : quantity;

  const tireGroupMap = new Map<string, TireSizeGroup>();

  for (const size of tireSizes) {
    tireGroupMap.set(size.id, {
      sizeId: size.id,
      label: size.label,
      sortOrder: size.sort_order,
      total: 0,
      positions: emptyTirePositions(),
      positionConditions: emptyPositionConditions(),
      items: [],
    });
  }

  for (const detail of tireDetails) {
    const item = itemsById.get(detail.item_id);
    if (!item || item.category !== "caucho") continue;
    const size = tireSizeById.get(detail.size_id);
    if (!size) continue;

    let group = tireGroupMap.get(size.id);
    if (!group) {
      group = {
        sizeId: size.id,
        label: size.label,
        sortOrder: size.sort_order,
        total: 0,
        positions: emptyTirePositions(),
        positionConditions: emptyPositionConditions(),
        items: [],
      };
      tireGroupMap.set(size.id, group);
    }

    const stock = stockFor(item.id, item.track_units, item.quantity);
    group.total += stock;
    group.positions[detail.position] += stock;
    group.positionConditions[detail.position][detail.condition] += stock;

    const paths = itemPhotoPaths.get(item.id) ?? [];
    group.items.push({
      id: item.id,
      category: "caucho",
      brand: item.brand,
      price: Number(item.price),
      stock,
      photoUrls: paths
        .map((path) => photoUrlByPath.get(path))
        .filter((url): url is string => Boolean(url)),
      condition: detail.condition,
      position: detail.position,
      sizeLabel: size.label,
      trackUnits: item.track_units,
    });
  }

  const rimGroupMap = new Map<string, RimSizeGroup>();

  for (const size of rimSizes) {
    rimGroupMap.set(size.id, {
      sizeId: size.id,
      label: size.label,
      sortOrder: size.sort_order,
      total: 0,
      materials: emptyRimMaterials(),
      materialConditions: emptyMaterialConditions(),
      items: [],
    });
  }

  for (const detail of rimDetails) {
    const item = itemsById.get(detail.item_id);
    if (!item || item.category !== "rin") continue;
    const size = rimSizeById.get(detail.size_id);
    if (!size) continue;

    let group = rimGroupMap.get(size.id);
    if (!group) {
      group = {
        sizeId: size.id,
        label: size.label,
        sortOrder: size.sort_order,
        total: 0,
        materials: emptyRimMaterials(),
        materialConditions: emptyMaterialConditions(),
        items: [],
      };
      rimGroupMap.set(size.id, group);
    }

    const stock = stockFor(item.id, item.track_units, item.quantity);
    group.total += stock;
    group.materials[detail.material] += stock;
    group.materialConditions[detail.material][detail.condition] += stock;

    const paths = itemPhotoPaths.get(item.id) ?? [];
    group.items.push({
      id: item.id,
      category: "rin",
      brand: item.brand,
      price: Number(item.price),
      stock,
      photoUrls: paths
        .map((path) => photoUrlByPath.get(path))
        .filter((url): url is string => Boolean(url)),
      condition: detail.condition,
      material: detail.material,
      holes: detail.holes,
      sizeLabel: size.label,
      trackUnits: item.track_units,
    });
  }

  const tires = Array.from(tireGroupMap.values()).sort(
    (a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label),
  );
  for (const group of tires) group.items.sort(sortItems);

  const rims = Array.from(rimGroupMap.values()).sort(
    (a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label),
  );
  for (const group of rims) group.items.sort(sortItems);

  return { tires, rims };
}

export function useInventorySummary() {
  return useQuery({
    queryKey: ["inventory-summary"],
    queryFn: fetchInventorySummary,
  });
}
