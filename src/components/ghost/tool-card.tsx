"use client";

import type { AgentToolConfig, ToolCapability } from "@/types/agent-tools";

const CAPABILITY_COLORS: Record<ToolCapability, string> = {
  swap: "oklch(0.7 0.15 270)",
  lend: "oklch(0.7 0.15 150)",
  borrow: "oklch(0.7 0.15 30)",
  stake: "oklch(0.7 0.15 200)",
  bridge: "oklch(0.7 0.15 310)",
  transfer: "oklch(0.7 0.15 120)",
  query: "oklch(0.7 0.1 220)",
  execute: "oklch(0.7 0.15 60)",
};

export function ToolCard({
  tool,
  onToggle,
  onRemove,
}: {
  tool: AgentToolConfig;
  onToggle?: (toolId: string, enabled: boolean) => void;
  onRemove?: (toolId: string) => void;
}) {
  return (
    <div
      className={`rounded-xl border p-4 transition-all ${
        tool.enabled
          ? "border-[oklch(1_0_0_/_0.1)] bg-[oklch(1_0_0_/_0.03)]"
          : "border-[oklch(1_0_0_/_0.05)] bg-[oklch(1_0_0_/_0.01)] opacity-50"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-semibold text-foreground">{tool.name}</span>
            <span className="text-[10px] font-mono text-muted-foreground/30">v{tool.version}</span>
          </div>
          <div className="text-xs text-muted-foreground/40 font-mono mb-2">
            {tool.protocol} &middot; chain {tool.chainId}
            {tool.endpoint && (
              <span> &middot; {new URL(tool.endpoint).hostname}</span>
            )}
          </div>

          <div className="flex flex-wrap gap-1">
            {tool.capabilities.map((cap) => (
              <span
                key={cap}
                className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium"
                style={{
                  backgroundColor: `color-mix(in oklch, ${CAPABILITY_COLORS[cap]} 15%, transparent)`,
                  color: CAPABILITY_COLORS[cap],
                }}
              >
                {cap}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 shrink-0">
          {onToggle && (
            <button
              onClick={() => onToggle(tool.id, !tool.enabled)}
              className={`relative w-9 h-5 rounded-full transition-colors ${
                tool.enabled ? "bg-[oklch(0.7_0.15_150)]" : "bg-[oklch(1_0_0_/_0.1)]"
              }`}
            >
              <div
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                  tool.enabled ? "left-[18px]" : "left-0.5"
                }`}
              />
            </button>
          )}
          {onRemove && (
            <button
              onClick={() => onRemove(tool.id)}
              className="text-[10px] text-red-400/50 hover:text-red-400/80 transition-colors"
            >
              Remove
            </button>
          )}
        </div>
      </div>

      {tool.config && Object.keys(tool.config).length > 0 && (
        <div className="mt-3 pt-2 border-t border-[oklch(1_0_0_/_0.05)]">
          <div className="text-[10px] font-mono text-muted-foreground/25 mb-1">Config</div>
          {Object.entries(tool.config).map(([key, val]) => (
            <div key={key} className="text-[10px] text-muted-foreground/35">
              <span className="font-mono text-muted-foreground/25">{key}:</span> {val}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
