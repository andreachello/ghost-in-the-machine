"use client";

import { useState } from "react";
import type { CreditTransaction, EconomyAgent } from "@/types/economy";
import { AGENT_ROLES } from "@/types/economy";

type FilterType = "all" | "earn" | "burn" | "commission";

interface EconomyLedgerProps {
  transactions: CreditTransaction[];
  agents: EconomyAgent[];
}

export function EconomyLedger({ transactions, agents }: EconomyLedgerProps) {
  const [filter, setFilter] = useState<FilterType>("all");

  const filtered = transactions.filter((tx) => {
    if (filter === "all") return true;
    if (filter === "earn") return tx.type === "earn" || tx.type === "commission_receive" || tx.type === "topup";
    if (filter === "burn") return tx.type === "burn";
    if (filter === "commission") return tx.type === "commission_pay" || tx.type === "commission_receive";
    return true;
  });

  const getAgent = (id: string) => agents.find((a) => a.id === id);

  const filters: { id: FilterType; label: string }[] = [
    { id: "all", label: "All" },
    { id: "earn", label: "Earnings" },
    { id: "burn", label: "Burns" },
    { id: "commission", label: "Commissions" },
  ];

  return (
    <div className="animate-fade-in">
      {/* Filters */}
      <div className="flex gap-2 mb-5">
        {filters.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`
              px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200
              ${filter === f.id
                ? "bg-[oklch(1_0_0_/_0.1)] text-foreground"
                : "text-muted-foreground/40 hover:text-muted-foreground/60"
              }
            `}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Transactions */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground/20 text-sm">No transactions</div>
      ) : (
        <div className="space-y-0.5">
          {filtered.map((tx, i) => {
            const agent = getAgent(tx.agentId);
            const role = agent ? AGENT_ROLES[agent.role] : null;
            const relatedAgent = tx.relatedAgentId ? getAgent(tx.relatedAgentId) : null;
            const relatedRole = relatedAgent ? AGENT_ROLES[relatedAgent.role] : null;
            const isCredit = tx.amount >= 0;

            return (
              <div
                key={tx.id}
                className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-[oklch(1_0_0_/_0.03)] transition-colors"
                style={{ animationDelay: `${i * 30}ms` }}
              >
                {/* Agent icon */}
                {role && (
                  <div
                    className="h-7 w-7 rounded-lg flex items-center justify-center text-[9px] font-bold shrink-0"
                    style={{
                      backgroundColor: `color-mix(in oklch, ${role.color} 15%, transparent)`,
                      color: role.color,
                    }}
                  >
                    {role.icon}
                  </div>
                )}

                {/* Description */}
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-foreground/70 truncate">{tx.description}</div>
                  {relatedRole && (
                    <div className="text-[10px] text-muted-foreground/30 flex items-center gap-1 mt-0.5">
                      {isCredit ? "← from" : "→ to"}{" "}
                      <span style={{ color: relatedRole.color }}>{relatedRole.label}</span>
                    </div>
                  )}
                </div>

                {/* Amount */}
                <div className={`font-mono text-sm font-medium shrink-0 ${
                  isCredit ? "text-emerald-400/80" : "text-red-400/70"
                }`}>
                  {isCredit ? "+" : ""}{tx.amount}c
                </div>

                {/* Time */}
                <div className="text-[10px] text-muted-foreground/20 font-mono w-8 text-right shrink-0">
                  {formatTime(tx.timestamp)}
                </div>
              </div>
            );
          })}
        </div>
      )}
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
