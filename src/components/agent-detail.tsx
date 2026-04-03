"use client";

import { useState } from "react";
import type { EconomyAgent, Commission, CreditTransaction } from "@/types/economy";
import { AGENT_ROLES } from "@/types/economy";

interface AgentDetailProps {
  agent: EconomyAgent;
  transactions: CreditTransaction[];
  commissions: Commission[];
  allAgents: EconomyAgent[];
  onTopUp: (amount: number) => void;
  onRetire: () => void;
  onClose: () => void;
}

export function AgentDetail({
  agent,
  transactions,
  commissions,
  allAgents,
  onTopUp,
  onRetire,
  onClose,
}: AgentDetailProps) {
  const [topUpAmount, setTopUpAmount] = useState("");
  const [showRetireConfirm, setShowRetireConfirm] = useState(false);
  const role = AGENT_ROLES[agent.role];
  const runway = agent.burnRate > 0 ? Math.round(agent.creditBalance / agent.burnRate) : Infinity;
  const netRate = agent.earnRate - agent.burnRate;

  const getAgentLabel = (id: string) => {
    const a = allAgents.find((x) => x.id === id);
    return a ? AGENT_ROLES[a.role].label : id;
  };

  return (
    <div className="rounded-2xl border border-[oklch(1_0_0_/_0.08)] bg-[oklch(1_0_0_/_0.02)] overflow-hidden animate-scale-in">
      {/* Header */}
      <div className="p-4 border-b border-[oklch(1_0_0_/_0.06)]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div
              className="h-10 w-10 rounded-xl flex items-center justify-center text-sm font-bold"
              style={{
                backgroundColor: `color-mix(in oklch, ${role.color} 15%, transparent)`,
                color: role.color,
              }}
            >
              {role.icon}
            </div>
            <div>
              <div className="font-semibold text-foreground">{role.label} Agent</div>
              <div className="font-mono text-[10px] text-muted-foreground/30">{agent.subdomain}</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground/30 hover:text-muted-foreground transition-colors text-lg leading-none"
          >
            &times;
          </button>
        </div>

        <div className="text-xs text-muted-foreground/40 mb-3">{agent.goal}</div>

        {/* Balance */}
        <div className="flex items-baseline gap-2 mb-2">
          <span className="font-mono text-3xl font-bold text-foreground">{agent.creditBalance.toLocaleString()}</span>
          <span className="text-xs text-muted-foreground/30">credits</span>
        </div>

        {/* Balance bar */}
        <div className="h-2 rounded-full bg-[oklch(1_0_0_/_0.06)] overflow-hidden mb-3">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min((agent.creditBalance / agent.startingBalance) * 100, 100)}%`,
              backgroundColor: role.color,
              opacity: 0.6,
            }}
          />
        </div>

        {/* Rate stats */}
        <div className="grid grid-cols-4 gap-3">
          <MiniStat label="Earn" value={`+${agent.earnRate}`} suffix="/hr" color="text-emerald-400" />
          <MiniStat label="Burn" value={`-${agent.burnRate}`} suffix="/hr" color="text-red-400" />
          <MiniStat
            label="Net"
            value={`${netRate >= 0 ? "+" : ""}${netRate}`}
            suffix="/hr"
            color={netRate >= 0 ? "text-emerald-400" : "text-red-400"}
          />
          <MiniStat label="Runway" value={runway === Infinity ? "∞" : `${runway}h`} color="text-foreground/60" />
        </div>
      </div>

      {/* Scrollable content */}
      <div className="max-h-[420px] overflow-y-auto">
        {/* Lifetime stats */}
        <div className="px-4 py-3 border-b border-[oklch(1_0_0_/_0.04)]">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <div className="text-[9px] uppercase tracking-wider text-muted-foreground/30 mb-0.5">Lifetime Earned</div>
              <div className="font-mono text-sm text-emerald-400/70">{agent.lifetimeEarned.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-wider text-muted-foreground/30 mb-0.5">Lifetime Spent</div>
              <div className="font-mono text-sm text-red-400/70">{agent.lifetimeSpent.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-wider text-muted-foreground/30 mb-0.5">Tasks Done</div>
              <div className="font-mono text-sm text-foreground/60">{agent.completedTasks}</div>
            </div>
          </div>
        </div>

        {/* Commissions */}
        {commissions.length > 0 && (
          <div className="px-4 py-3 border-b border-[oklch(1_0_0_/_0.04)]">
            <div className="text-[9px] uppercase tracking-[0.15em] text-muted-foreground/30 mb-2">Commissions</div>
            <div className="space-y-1.5">
              {commissions.slice(0, 5).map((c) => {
                const isFrom = c.fromAgentId === agent.id;
                return (
                  <div key={c.id} className="flex items-center gap-2 text-[11px]">
                    <span className={isFrom ? "text-red-400/60" : "text-emerald-400/60"}>
                      {isFrom ? "→" : "←"}
                    </span>
                    <span className="text-foreground/60">
                      {isFrom ? `Hired ${getAgentLabel(c.toAgentId)}` : `Hired by ${getAgentLabel(c.fromAgentId)}`}
                    </span>
                    <span className="font-mono text-muted-foreground/30 ml-auto">{c.creditCost}c</span>
                    <span className={`text-[9px] uppercase ${
                      c.status === "completed" ? "text-emerald-400/50" :
                      c.status === "in_progress" ? "text-violet-400/50" :
                      c.status === "disputed" ? "text-red-400/50" :
                      "text-muted-foreground/30"
                    }`}>
                      {c.status.replace("_", " ")}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Recent transactions */}
        <div className="px-4 py-3 border-b border-[oklch(1_0_0_/_0.04)]">
          <div className="text-[9px] uppercase tracking-[0.15em] text-muted-foreground/30 mb-2">Recent Transactions</div>
          {transactions.length === 0 ? (
            <div className="text-[11px] text-muted-foreground/20 py-2">No transactions yet</div>
          ) : (
            <div className="space-y-1">
              {transactions.map((tx) => (
                <div key={tx.id} className="flex items-center gap-2 py-1">
                  <span className={`font-mono text-[11px] font-medium w-12 text-right ${
                    tx.amount >= 0 ? "text-emerald-400/70" : "text-red-400/70"
                  }`}>
                    {tx.amount >= 0 ? "+" : ""}{tx.amount}
                  </span>
                  <span className="text-[11px] text-foreground/50 flex-1 truncate">{tx.description}</span>
                  <span className="text-[9px] text-muted-foreground/20 font-mono shrink-0">
                    {formatTime(tx.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="px-4 py-3">
          <div className="text-[9px] uppercase tracking-[0.15em] text-muted-foreground/30 mb-2">Economy Controls</div>

          {/* Top-up */}
          <div className="flex gap-2 mb-3">
            <div className="flex-1 relative">
              <input
                type="number"
                placeholder="Amount"
                value={topUpAmount}
                onChange={(e) => setTopUpAmount(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && topUpAmount) {
                    onTopUp(Number(topUpAmount));
                    setTopUpAmount("");
                  }
                }}
                className="
                  w-full bg-[oklch(1_0_0_/_0.05)] rounded-lg px-3 py-2 text-xs font-mono
                  text-foreground placeholder:text-muted-foreground/20
                  border border-[oklch(1_0_0_/_0.08)] outline-none
                  focus:border-emerald-500/30 transition-colors
                "
              />
            </div>
            <button
              onClick={() => {
                if (topUpAmount) {
                  onTopUp(Number(topUpAmount));
                  setTopUpAmount("");
                }
              }}
              disabled={!topUpAmount || Number(topUpAmount) <= 0}
              className="
                px-4 py-2 rounded-lg text-xs font-medium
                bg-emerald-500/10 text-emerald-400
                hover:bg-emerald-500/20 transition-colors
                disabled:opacity-30 disabled:cursor-not-allowed
              "
            >
              Top Up
            </button>
          </div>

          {/* Retire */}
          {!showRetireConfirm ? (
            <button
              onClick={() => setShowRetireConfirm(true)}
              className="text-[11px] text-red-400/40 hover:text-red-400/70 transition-colors"
            >
              Retire this agent...
            </button>
          ) : (
            <div className="flex items-center gap-2 animate-fade-in">
              <span className="text-[11px] text-red-400/60">Permanently retire?</span>
              <button
                onClick={() => { onRetire(); setShowRetireConfirm(false); }}
                className="px-2 py-1 rounded text-[10px] font-medium bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
              >
                Confirm
              </button>
              <button
                onClick={() => setShowRetireConfirm(false)}
                className="px-2 py-1 rounded text-[10px] text-muted-foreground/40 hover:text-muted-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, suffix, color }: { label: string; value: string; suffix?: string; color: string }) {
  return (
    <div>
      <div className="text-[9px] uppercase tracking-wider text-muted-foreground/30 mb-0.5">{label}</div>
      <div className={`font-mono text-xs font-medium ${color}`}>
        {value}{suffix && <span className="text-muted-foreground/20">{suffix}</span>}
      </div>
    </div>
  );
}

function formatTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60000) return "now";
  if (diff < 3600000) return `${Math.round(diff / 60000)}m`;
  if (diff < 86400000) return `${Math.round(diff / 3600000)}h`;
  return `${Math.round(diff / 86400000)}d`;
}
