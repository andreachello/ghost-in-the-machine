"use client";

import { useQuery } from "@tanstack/react-query";

interface AgentStatus {
  pendingSignals: number;
  totalDecisions: number;
  pendingApprovals: number;
  pendingPayments: number;
}

export function useAgentStatus() {
  return useQuery<AgentStatus>({
    queryKey: ["agent-status"],
    queryFn: async () => {
      const res = await fetch("/api/agent/run");
      if (!res.ok) throw new Error("Failed to fetch agent status");
      return res.json();
    },
    refetchInterval: 5000,
  });
}
