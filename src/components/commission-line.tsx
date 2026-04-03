"use client";

import type { Commission, EconomyAgent } from "@/types/economy";
import { AGENT_ROLES } from "@/types/economy";

interface CommissionLineProps {
  commission: Commission;
  fromAgent?: EconomyAgent;
  toAgent?: EconomyAgent;
}

export function CommissionLine({ commission, fromAgent, toAgent }: CommissionLineProps) {
  if (!fromAgent || !toAgent) return null;

  const fromRole = AGENT_ROLES[fromAgent.role];
  const toRole = AGENT_ROLES[toAgent.role];
  const isPending = commission.status === "pending";

  return (
    <div
      className={`
        flex items-center gap-3 px-3 py-2 rounded-xl
        transition-all duration-200
        ${isPending ? "bg-[oklch(1_0_0_/_0.02)]" : "bg-violet-500/5 border border-violet-500/10"}
      `}
    >
      {/* From */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          className="h-5 w-5 rounded-md flex items-center justify-center text-[8px] font-bold"
          style={{
            backgroundColor: `color-mix(in oklch, ${fromRole.color} 20%, transparent)`,
            color: fromRole.color,
          }}
        >
          {fromRole.icon}
        </div>
        <span className="text-[11px] font-medium text-foreground/70">{fromRole.label}</span>
      </div>

      {/* Arrow with credits */}
      <div className="flex items-center gap-1.5 flex-1 min-w-0">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-violet-500/20 to-transparent relative">
          {!isPending && (
            <div className="absolute inset-0 overflow-hidden">
              <div className="h-full w-3 bg-violet-400/30 rounded-full animate-[shimmer_2s_ease-in-out_infinite]" />
            </div>
          )}
        </div>
        <span className="font-mono text-[10px] text-violet-400/60 shrink-0">
          {commission.creditCost}c
        </span>
        <svg className="h-3 w-3 text-violet-400/40 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </div>

      {/* To */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          className="h-5 w-5 rounded-md flex items-center justify-center text-[8px] font-bold"
          style={{
            backgroundColor: `color-mix(in oklch, ${toRole.color} 20%, transparent)`,
            color: toRole.color,
          }}
        >
          {toRole.icon}
        </div>
        <span className="text-[11px] font-medium text-foreground/70">{toRole.label}</span>
      </div>

      {/* Task */}
      <div className="flex-1 min-w-0 ml-2">
        <span className="text-[10px] text-muted-foreground/40 truncate block">{commission.task}</span>
      </div>

      {/* Status */}
      <div className={`text-[9px] font-medium uppercase tracking-wider shrink-0 ${
        isPending ? "text-muted-foreground/30" : "text-violet-400/60"
      }`}>
        {commission.status.replace("_", " ")}
      </div>
    </div>
  );
}
