import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

export function useScans() {
  return useQuery({
    queryKey: [api.scans.list.path],
    queryFn: async () => {
      const res = await fetch(api.scans.list.path);
      if (!res.ok) throw new Error("Failed to fetch scans");
      return api.scans.list.responses[200].parse(await res.json());
    },
    // Refresh every 5 seconds to show new incoming scans
    refetchInterval: 5000,
  });
}

export function useScan(id: number | null) {
  return useQuery({
    queryKey: [api.scans.get.path, id],
    queryFn: async () => {
      if (!id) return null;
      const url = buildUrl(api.scans.get.path, { id });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch scan details");
      return api.scans.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}
