"use client";

import type { EconomyAgent } from "@/types/economy";
import { AGENT_ROLES } from "@/types/economy";

const healthConfig: Record<string, { bg: string; border: string; dot: string; label: string }> = {
  thriving: { bg: "bg-emerald-500/5", border: "border-emerald-500/20", dot: "bg-emerald-500", label: "Thriving" },
  healthy: { bg: "bg-[oklch(1_0_0_/_0.03)]", border: "border-[oklch(1_0_0_/_0.08)]", dot: "bg-emerald-400", label: "Healthy" },
  struggling: { bg: "bg-amber-500/5", border: "border-amber-500/20", dot: "bg-amber-500", label: "Struggling" },
  critical: { bg: "bg-red-500/5", border: "border-red-500/20", dot: "bg-red-500", label: "Critical" },
  dead: { bg: "bg-zinc-900/50", border: "border-zinc-700/30", dot: "bg-zinc-600", label: "Dead" },
};

interface AgentNodeProps {
  agent: EconomyAgent;
  isSelected: boolean;
  hasActiveFlow: boolean;
  onClick: () => void;
}

export function AgentNode({ agent, isSelected, hasActiveFlow, onClick }: AgentNodeProps) {
  const role = AGENT_ROLES[agent.role];
  const h = healthConfig[agent.status] || healthConfig.healthy;
  const runway = agent.burnRate > 0 ? Math.round(agent.creditBalance / agent.burnRate) : Infinity;
  const balancePercent = Math.min((agent.creditBalance / agent.startingBalance) * 100, 100);

  return (
    <button
      onClick={onClick}
      className={`
        relative text-left rounded-2xl border p-4 w-full
        transition-all duration-300 ease-out cursor-pointer
        ${isSelected
          ? `${h.bg} border-[oklch(1_0_0_/_0.2)] shadow-[0_0_30px_oklch(0.7_0.15_270_/_0.06)]`
          : `${h.bg} ${h.border} hover:border-[oklch(1_0_0_/_0.15)]`
        }
        hover:translate-y-[-1px] hover:shadow-lg
        ${agent.status === "dead" ? "opacity-50 grayscale" : ""}
      `}
    >
      {/* Role accent */}
      <div
        className="absolute top-0 left-4 right-4 h-[2px] rounded-b-full"
        style={{ backgroundColor: role.color, opacity: agent.status === "dead" ? 0.1 : 0.4 }}
      />

      {/* Active flow indicator */}
      {hasActiveFlow && agent.status !== "dead" && (
        <div className="absolute top-2 right-2">
          <div className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-pulse" />
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-3 mb-3">
        <div
          className="h-9 w-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0"
          style={{
            backgroundColor: `color-mix(in oklch, ${role.color} 15%, transparent)`,
            color: role.color,
          }}
        >
          {role.icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-foreground truncate">{role.label}</div>
          <div className="font-mono text-[10px] text-muted-foreground/30 truncate">{agent.subdomain}</div>
        </div>
        <div className="flex items-center gap-1.5">
          <div className={`h-2 w-2 rounded-full ${h.dot} ${agent.status === "critical" || agent.status === "struggling" ? "animate-pulse" : ""}`} />
        </div>
      </div>

      {/* Balance bar */}
      <div className="mb-3">
        <div className="flex items-baseline justify-between mb-1">
          <span className="font-mono text-lg font-bold text-foreground">
            {agent.creditBalance.toLocaleString()}
          </span>
          <span className="text-[10px] text-muted-foreground/30">credits</span>
        </div>
        <div className="h-1.5 rounded-full bg-[oklch(1_0_0_/_0.06)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${balancePercent}%`,
              backgroundColor:
                balancePercent > 60 ? "oklch(0.7 0.15 150)" :
                balancePercent > 30 ? "oklch(0.7 0.15 80)" :
                "oklch(0.7 0.15 30)",
            }}
          />
        </div>
      </div>

      {/* Rates */}
      <div className="flex items-center justify-between text-[10px]">
        <div className="flex items-center gap-3">
          <span className="text-emerald-400/70">
            +{agent.earnRate}<span className="text-muted-foreground/20">/hr</span>
          </span>
          <span className="text-red-400/70">
            -{agent.burnRate}<span className="text-muted-foreground/20">/hr</span>
          </span>
        </div>
        <span className="text-muted-foreground/30 font-mono">
          {runway === Infinity ? "∞" : `${runway}h`} runway
        </span>
      </div>

      {/* Last action */}
      <div className="mt-2.5 pt-2.5 border-t border-[oklch(1_0_0_/_0.04)]">
        <div className="text-[10px] text-muted-foreground/30 truncate">
          {agent.lastActionDescription}
        </div>
      </div>
    </button>
  );
}
