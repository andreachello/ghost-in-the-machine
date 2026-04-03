"use client";

import { useState, useMemo } from "react";
import type { EconomyAgent, Commission, CreditTransaction, AgentRole } from "@/types/economy";
import { AGENT_ROLES } from "@/types/economy";
import { AgentNode } from "./agent-node";
import { CommissionLine } from "./commission-line";
import { EconomyPulse } from "./economy-pulse";
import { AgentDetail } from "./agent-detail";
import { EconomyControls } from "./economy-controls";

interface EconomyOverviewProps {
  agents: EconomyAgent[];
  commissions: Commission[];
  transactions: CreditTransaction[];
  totalCredits: number;
  systemVelocity: number;
  agentsAtRisk: number;
  totalTransactionsToday: number;
  onTopUp: (agentId: string, amount: number) => void;
  onRetire: (agentId: string) => void;
  onSpawn: (role: AgentRole) => void;
}

export function EconomyOverview({
  agents,
  commissions,
  transactions,
  totalCredits,
  systemVelocity,
  agentsAtRisk,
  totalTransactionsToday,
  onTopUp,
  onRetire,
  onSpawn,
}: EconomyOverviewProps) {
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [view, setView] = useState<"map" | "controls">("map");

  const selectedAgent = agents.find((a) => a.id === selectedAgentId);

  // Active commission flows (for drawing lines)
  const activeFlows = useMemo(
    () => commissions.filter((c) => c.status === "in_progress" || c.status === "pending"),
    [commissions]
  );

  const agentTransactions = useMemo(
    () =>
      selectedAgentId
        ? transactions.filter((t) => t.agentId === selectedAgentId).slice(0, 20)
        : [],
    [selectedAgentId, transactions]
  );

  const agentCommissions = useMemo(
    () =>
      selectedAgentId
        ? commissions.filter(
            (c) => c.fromAgentId === selectedAgentId || c.toAgentId === selectedAgentId
          )
        : [],
    [selectedAgentId, commissions]
  );

  return (
    <div className="animate-fade-in">
      {/* Economy header bar */}
      <div className="flex items-center justify-between mb-6">
        <EconomyPulse
          totalCredits={totalCredits}
          velocity={systemVelocity}
          atRisk={agentsAtRisk}
          totalTx={totalTransactionsToday}
          agentCount={agents.length}
        />
        <div className="flex gap-1 p-1 rounded-xl bg-[oklch(1_0_0_/_0.04)]">
          <button
            onClick={() => setView("map")}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
              view === "map" ? "text-foreground bg-[oklch(1_0_0_/_0.08)]" : "text-muted-foreground/50"
            }`}
          >
            Map
          </button>
          <button
            onClick={() => setView("controls")}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
              view === "controls" ? "text-foreground bg-[oklch(1_0_0_/_0.08)]" : "text-muted-foreground/50"
            }`}
          >
            Controls
          </button>
        </div>
      </div>

      {view === "controls" ? (
        <EconomyControls
          agents={agents}
          onTopUp={onTopUp}
          onRetire={onRetire}
          onSpawn={onSpawn}
        />
      ) : (
        <div className="grid grid-cols-[1fr_380px] gap-6">
          {/* Left: Agent grid + flows */}
          <div>
            {/* Commission flows */}
            {activeFlows.length > 0 && (
              <div className="mb-4 space-y-1.5">
                {activeFlows.map((c) => (
                  <CommissionLine
                    key={c.id}
                    commission={c}
                    fromAgent={agents.find((a) => a.id === c.fromAgentId)}
                    toAgent={agents.find((a) => a.id === c.toAgentId)}
                  />
                ))}
              </div>
            )}

            {/* Agent grid */}
            <div className="grid grid-cols-2 gap-3 stagger-children">
              {agents.map((agent) => (
                <AgentNode
                  key={agent.id}
                  agent={agent}
                  isSelected={selectedAgentId === agent.id}
                  hasActiveFlow={activeFlows.some(
                    (f) => f.fromAgentId === agent.id || f.toAgentId === agent.id
                  )}
                  onClick={() =>
                    setSelectedAgentId(selectedAgentId === agent.id ? null : agent.id)
                  }
                />
              ))}
            </div>
          </div>

          {/* Right: Detail panel */}
          <div className="min-h-[500px]">
            {selectedAgent ? (
              <AgentDetail
                agent={selectedAgent}
                transactions={agentTransactions}
                commissions={agentCommissions}
                allAgents={agents}
                onTopUp={(amount) => onTopUp(selectedAgent.id, amount)}
                onRetire={() => onRetire(selectedAgent.id)}
                onClose={() => setSelectedAgentId(null)}
              />
            ) : (
              <div className="rounded-2xl border border-[oklch(1_0_0_/_0.06)] bg-[oklch(1_0_0_/_0.02)] h-full flex items-center justify-center">
                <div className="text-center text-muted-foreground/20 text-sm">
                  <div className="mb-2">Select an agent to inspect</div>
                  <div className="text-xs text-muted-foreground/10">
                    View balance, transactions, commissions, and controls
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
