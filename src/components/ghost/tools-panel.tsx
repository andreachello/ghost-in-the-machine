"use client";

import { useState, useCallback } from "react";
import type { AgentToolConfig } from "@/types/agent-tools";
import { ToolCard } from "./tool-card";

export function ToolsPanel({
  tools,
  orgDomain,
  onRefresh,
}: {
  tools: AgentToolConfig[];
  orgDomain: string;
  onRefresh: () => void;
}) {
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const handleToggle = useCallback(
    async (toolId: string, enabled: boolean) => {
      setUpdating(true);
      setError("");
      try {
        const res = await fetch("/api/ghost/tools", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ org: orgDomain, toolId, updates: { enabled } }),
        });
        if (!res.ok) {
          const data = await res.json();
          setError(data.error || "Failed to update");
        }
        onRefresh();
      } catch {
        setError("Network error");
      }
      setUpdating(false);
    },
    [orgDomain, onRefresh],
  );

  const handleRemove = useCallback(
    async (toolId: string) => {
      setUpdating(true);
      setError("");
      try {
        const res = await fetch("/api/ghost/tools", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ org: orgDomain, toolId }),
        });
        if (!res.ok) {
          const data = await res.json();
          setError(data.error || "Failed to remove");
        }
        onRefresh();
      } catch {
        setError("Network error");
      }
      setUpdating(false);
    },
    [orgDomain, onRefresh],
  );

  return (
    <div className="flex flex-col h-full">
      <div className="px-5 py-3 border-b border-[oklch(1_0_0_/_0.06)]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-muted-foreground/30">
            {tools.length} tool{tools.length !== 1 ? "s" : ""} installed
          </span>
          {updating && (
            <span className="text-xs text-muted-foreground/25 animate-pulse">Updating...</span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {tools.length === 0 ? (
          <div className="text-sm text-muted-foreground/20 py-12 text-center">
            No tools installed.
          </div>
        ) : (
          tools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              onToggle={handleToggle}
              onRemove={handleRemove}
            />
          ))
        )}

        {error && (
          <div className="text-xs text-red-400/60 text-center">{error}</div>
        )}
      </div>

      <div className="px-5 py-3 border-t border-[oklch(1_0_0_/_0.06)]">
        <div className="text-xs text-muted-foreground/20 leading-relaxed">
          Protocols and tools stored in ENS text records. Agents use these to interact with DeFi.
        </div>
      </div>
    </div>
  );
}
