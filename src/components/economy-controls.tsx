"use client";

import { useState } from "react";
import type { EconomyAgent, AgentRole } from "@/types/economy";
import { AGENT_ROLES, ACTION_COSTS } from "@/types/economy";

interface EconomyControlsProps {
  agents: EconomyAgent[];
  onTopUp: (agentId: string, amount: number) => void;
  onRetire: (agentId: string) => void;
  onSpawn: (role: AgentRole) => void;
}

export function EconomyControls({ agents, onTopUp, onRetire, onSpawn }: EconomyControlsProps) {
  const [selectedSpawnRole, setSelectedSpawnRole] = useState<AgentRole | null>(null);

  const existingRoles = new Set(agents.filter((a) => a.status !== "dead").map((a) => a.role));

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Spawn new agent */}
      <div>
        <div className="text-xs uppercase tracking-[0.15em] text-muted-foreground/40 mb-4">Spawn New Agent</div>
        <div className="grid grid-cols-4 gap-2">
          {(Object.entries(AGENT_ROLES) as [AgentRole, typeof AGENT_ROLES[AgentRole]][]).map(([roleId, role]) => {
            const exists = existingRoles.has(roleId);
            return (
              <button
                key={roleId}
                onClick={() => {
                  if (!exists) {
                    setSelectedSpawnRole(selectedSpawnRole === roleId ? null : roleId);
                  }
                }}
                className={`
                  relative p-3 rounded-xl border text-left transition-all duration-200
                  ${exists
                    ? "border-[oklch(1_0_0_/_0.04)] bg-[oklch(1_0_0_/_0.01)] opacity-40 cursor-not-allowed"
                    : selectedSpawnRole === roleId
                      ? "border-[oklch(1_0_0_/_0.15)] bg-[oklch(1_0_0_/_0.05)]"
                      : "border-[oklch(1_0_0_/_0.06)] bg-[oklch(1_0_0_/_0.02)] hover:border-[oklch(1_0_0_/_0.1)]"
                  }
                `}
              >
                <div
                  className="h-7 w-7 rounded-lg flex items-center justify-center text-[10px] font-bold mb-2"
                  style={{
                    backgroundColor: `color-mix(in oklch, ${role.color} 15%, transparent)`,
                    color: role.color,
                  }}
                >
                  {role.icon}
                </div>
                <div className="text-xs font-medium text-foreground">{role.label}</div>
                <div className="text-[10px] text-muted-foreground/30 mt-0.5">
                  {exists ? "Active" : "1000 credits"}
                </div>
              </button>
            );
          })}
        </div>
        {selectedSpawnRole && (
          <div className="mt-3 flex items-center gap-3 animate-fade-in">
            <span className="text-xs text-muted-foreground/50">
              Deploy {AGENT_ROLES[selectedSpawnRole].label} agent with 1000 starting credits?
            </span>
            <button
              onClick={() => {
                onSpawn(selectedSpawnRole);
                setSelectedSpawnRole(null);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-foreground text-background hover:opacity-90 transition-opacity"
            >
              Deploy
            </button>
            <button
              onClick={() => setSelectedSpawnRole(null)}
              className="text-xs text-muted-foreground/40 hover:text-muted-foreground transition-colors"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Agent health overview */}
      <div>
        <div className="text-xs uppercase tracking-[0.15em] text-muted-foreground/40 mb-4">Agent Health</div>
        <div className="space-y-2">
          {agents.map((agent) => {
            const role = AGENT_ROLES[agent.role];
            const runway = agent.burnRate > 0 ? Math.round(agent.creditBalance / agent.burnRate) : Infinity;
            const netRate = agent.earnRate - agent.burnRate;

            return (
              <div
                key={agent.id}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[oklch(1_0_0_/_0.02)] border border-[oklch(1_0_0_/_0.04)]"
              >
                <div
                  className="h-7 w-7 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0"
                  style={{
                    backgroundColor: `color-mix(in oklch, ${role.color} 15%, transparent)`,
                    color: role.color,
                  }}
                >
                  {role.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-foreground">{role.label}</div>
                </div>
                <div className="font-mono text-xs text-foreground/60 w-16 text-right">{agent.creditBalance}c</div>
                <div className={`font-mono text-[10px] w-14 text-right ${netRate >= 0 ? "text-emerald-400/60" : "text-red-400/60"}`}>
                  {netRate >= 0 ? "+" : ""}{netRate}/hr
                </div>
                <div className="font-mono text-[10px] text-muted-foreground/30 w-12 text-right">
                  {runway === Infinity ? "∞" : `${runway}h`}
                </div>
                <div className={`h-2 w-2 rounded-full shrink-0 ${
                  agent.status === "thriving" ? "bg-emerald-500" :
                  agent.status === "healthy" ? "bg-emerald-400" :
                  agent.status === "struggling" ? "bg-amber-500 animate-pulse" :
                  agent.status === "critical" ? "bg-red-500 animate-pulse" :
                  "bg-zinc-600"
                }`} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Cost schedule */}
      <div>
        <div className="text-xs uppercase tracking-[0.15em] text-muted-foreground/40 mb-4">Action Cost Schedule</div>
        <div className="grid grid-cols-3 gap-4">
          {(["cheap", "medium", "expensive"] as const).map((cat) => {
            const items = ACTION_COSTS.filter((c) => c.category === cat);
            return (
              <div key={cat}>
                <div className={`text-[10px] uppercase tracking-wider mb-2 ${
                  cat === "cheap" ? "text-emerald-400/50" :
                  cat === "medium" ? "text-amber-400/50" :
                  "text-red-400/50"
                }`}>
                  {cat} ({cat === "cheap" ? "0-2c" : cat === "medium" ? "5-10c" : "15-50c"})
                </div>
                <div className="space-y-1">
                  {items.map((item) => (
                    <div key={item.action} className="flex items-center justify-between">
                      <span className="text-[10px] text-muted-foreground/50">{item.action}</span>
                      <span className="font-mono text-[10px] text-muted-foreground/30">{item.cost}c</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
