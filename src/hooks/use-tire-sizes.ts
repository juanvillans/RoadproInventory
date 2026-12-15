import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export function useTireSizes() {
  return useQuery({
    queryKey: ["tire-sizes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tire_sizes")
        .select("id, label, sort_order")
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return data ?? [];
    },
  });
}
