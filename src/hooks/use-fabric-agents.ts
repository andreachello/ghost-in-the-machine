"use client";

import { useQuery } from "@tanstack/react-query";
import type { FabricProjectData } from "@/types/fabric";

export function useFabricAgents() {
  return useQuery<FabricProjectData>({
    queryKey: ["fabric-agents"],
    queryFn: async () => {
      const res = await fetch("/api/fabric/agents");
      if (!res.ok) throw new Error("Failed to fetch fabric agents");
      return res.json();
    },
    refetchInterval: 10000,
  });
}
