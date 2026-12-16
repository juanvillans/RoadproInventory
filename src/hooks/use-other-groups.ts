import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { InventoryItemSummary } from "@/hooks/use-inventory-summary";

export interface OtherGroup {
  id: string;
  name: string;
  sortOrder: number;
  total: number;
  items: InventoryItemSummary[];
}

export function useOtherGroups() {
  return useQuery({
    queryKey: ["other-groups"],
    queryFn: async () => {
      const [groupsRes, itemsRes, detailsRes] = await Promise.all([
        supabase
          .from("other_groups")
          .select("id, name, sort_order")
          .order("sort_order", { ascending: true }),
        supabase
          .from("items")
          .select("id, brand, price, quantity, photo_path, photo_paths")
          .eq("category", "otro")
          .eq("is_active", true),
        supabase.from("other_details").select("item_id, group_id"),
      ]);

      const firstError =
        groupsRes.error ?? itemsRes.error ?? detailsRes.error;
      if (firstError) throw firstError;

      const groups = groupsRes.data ?? [];
      const items = itemsRes.data ?? [];
      const details = detailsRes.data ?? [];

      const groupsById = new Map<string, OtherGroup>();
      for (const group of groups) {
        groupsById.set(group.id, {
          id: group.id,
          name: group.name,
          sortOrder: group.sort_order,
          total: 0,
          items: [],
        });
      }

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

      const itemsById = new Map(items.map((item) => [item.id, item]));

      for (const detail of details) {
        const item = itemsById.get(detail.item_id);
        const group = groupsById.get(detail.group_id);
        if (!item || !group) continue;

        const stock = item.quantity;
        const paths = itemPhotoPaths.get(item.id) ?? [];

        group.total += stock;
        group.items.push({
          id: item.id,
          category: "otro",
          brand: item.brand,
          price: Number(item.price),
          stock,
          photoUrls: paths
            .map((path) => photoUrlByPath.get(path))
            .filter((url): url is string => Boolean(url)),
          condition: "nuevo",
          sizeLabel: group.name,
          trackUnits: false,
        });
      }

      const result = Array.from(groupsById.values()).sort((a, b) =>
        a.name.localeCompare(b.name, "es", { sensitivity: "base" }),
      );
      for (const group of result) {
        group.items.sort(
          (a, b) =>
            (a.brand ?? "").localeCompare(b.brand ?? "") || a.price - b.price,
        );
      }

      return result;
    },
  });
}
