"use client";

import { useState } from "react";
import { useSignals, usePayments, useApprovals, useApprovePayment } from "@/hooks/use-store-data";
import type { Signal } from "@/types/signal";
import type { Payment } from "@/types/payment";

type FilterType = "all" | "signals" | "payments" | "approvals";

const signalIcons: Record<string, string> = {
  work_completion: "W",
  time_based: "T",
  financial: "F",
  human: "H",
};

const signalColors: Record<string, string> = {
  work_completion: "bg-blue-500/15 text-blue-400",
  time_based: "bg-violet-500/15 text-violet-400",
  financial: "bg-emerald-500/15 text-emerald-400",
  human: "bg-amber-500/15 text-amber-400",
};

const paymentStatusColors: Record<string, string> = {
  executed: "text-emerald-400",
  pending: "text-amber-400",
  failed: "text-red-400",
  rejected: "text-zinc-500",
  approved: "text-blue-400",
};

interface FeedItem {
  id: string;
  type: "signal" | "payment" | "approval";
  timestamp: number;
  data: Signal | Payment | { decision: { id: string; action: string; reason: string; amount: number; escalationLevel: string }; payment: Payment | null; employee: { subdomain: string } | null };
}

export function ActivityFeed() {
  const [filter, setFilter] = useState<FilterType>("all");
  const { data: signals = [] } = useSignals();
  const { data: payments = [] } = usePayments();
  const { data: approvals = [] } = useApprovals();
  const approveMutation = useApprovePayment();

  // Build unified feed
  const items: FeedItem[] = [];

  if (filter === "all" || filter === "signals") {
    signals.forEach((s) =>
      items.push({ id: `sig-${s.id}`, type: "signal", timestamp: s.timestamp, data: s })
    );
  }
  if (filter === "all" || filter === "payments") {
    payments.forEach((p) =>
      items.push({ id: `pay-${p.id}`, type: "payment", timestamp: p.createdAt, data: p })
    );
  }
  if (filter === "all" || filter === "approvals") {
    approvals.forEach((a) =>
      items.push({
        id: `apr-${a.decision.id}`,
        type: "approval",
        timestamp: Date.now(),
        data: a,
      })
    );
  }

  items.sort((a, b) => b.timestamp - a.timestamp);

  const filters: { id: FilterType; label: string; count?: number }[] = [
    { id: "all", label: "All" },
    { id: "signals", label: "Signals", count: signals.length },
    { id: "payments", label: "Payments", count: payments.length },
    { id: "approvals", label: "Approvals", count: approvals.length },
  ];

  return (
    <div className="animate-fade-in">
      {/* Filter pills */}
      <div className="flex gap-2 mb-5">
        {filters.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`
              px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200
              ${filter === f.id
                ? "bg-[oklch(1_0_0_/_0.1)] text-foreground"
                : "text-muted-foreground/50 hover:text-muted-foreground"
              }
            `}
          >
            {f.label}
            {f.count !== undefined && f.count > 0 && (
              <span className="ml-1.5 text-muted-foreground/40">{f.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* Feed */}
      {items.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground/30 text-sm">
          No activity yet
        </div>
      ) : (
        <div className="space-y-1 stagger-children">
          {items.slice(0, 50).map((item) => {
            if (item.type === "signal") {
              const signal = item.data as Signal;
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-[oklch(1_0_0_/_0.03)] transition-colors"
                >
                  <div className={`h-7 w-7 rounded-lg flex items-center justify-center text-[10px] font-bold ${signalColors[signal.type] || "bg-zinc-500/15 text-zinc-400"}`}>
                    {signalIcons[signal.type] || "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm text-foreground">{signal.type.replace("_", " ")}</span>
                    <span className="text-sm text-muted-foreground/40 ml-2">{signal.targetSubdomain}</span>
                  </div>
                  <div className="text-xs text-muted-foreground/30 font-mono">
                    {new Date(signal.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              );
            }

            if (item.type === "payment") {
              const payment = item.data as Payment;
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-[oklch(1_0_0_/_0.03)] transition-colors"
                >
                  <div className="h-7 w-7 rounded-lg flex items-center justify-center text-[10px] font-bold bg-[oklch(1_0_0_/_0.06)] text-muted-foreground">
                    $
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm text-foreground font-mono">${payment.amount.toLocaleString()}</span>
                    <span className="text-sm text-muted-foreground/40 ml-2">{payment.employeeSubdomain}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-medium ${paymentStatusColors[payment.status] || ""}`}>
                      {payment.status}
                    </span>
                    <span className="text-xs text-muted-foreground/30 font-mono">
                      {new Date(payment.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
              );
            }

            if (item.type === "approval") {
              const approval = item.data as FeedItem["data"] & { decision: { id: string; action: string; reason: string; amount: number; escalationLevel: string }; employee: { subdomain: string } | null };
              return (
                <div
                  key={item.id}
                  className="px-4 py-4 rounded-xl border border-amber-500/20 bg-amber-500/5"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                      <span className="text-xs uppercase tracking-wider font-semibold text-amber-400">
                        {approval.decision.escalationLevel === "escalate_and_suspend" ? "Ledger Required" : "Approval Needed"}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-foreground">
                      ${approval.decision.amount?.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground mb-3">
                    {approval.employee?.subdomain} — {approval.decision.reason}
                  </div>
                  <button
                    onClick={() => approveMutation.mutate({ decisionId: approval.decision.id })}
                    disabled={approveMutation.isPending}
                    className="
                      px-3 py-1.5 rounded-lg text-xs font-medium
                      bg-amber-500/20 text-amber-300
                      hover:bg-amber-500/30 transition-colors
                      disabled:opacity-40
                    "
                  >
                    {approveMutation.isPending ? "Approving..." : "Approve & Execute"}
                  </button>
                </div>
              );
            }
            return null;
          })}
        </div>
      )}
    </div>
  );
}
