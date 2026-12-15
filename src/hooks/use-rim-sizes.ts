import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export function useRimSizes() {
  return useQuery({
    queryKey: ["rim-sizes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rim_sizes")
        .select("id, label, sort_order")
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return data ?? [];
    },
  });
}
