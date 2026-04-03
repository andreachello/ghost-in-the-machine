"use client";

import { useState } from "react";
import type { Employee } from "@/types/employee";
import { useSendSignal } from "@/hooks/use-store-data";

const statusConfig: Record<string, { color: string; label: string }> = {
  active: { color: "bg-emerald-500", label: "Active" },
  inactive: { color: "bg-zinc-500", label: "Inactive" },
  suspended: { color: "bg-amber-500", label: "Suspended" },
  churned: { color: "bg-red-500", label: "Churned" },
};

const payLabel: Record<string, string> = {
  hourly: "/hr",
  monthly: "/mo",
  milestone: "/ms",
};

interface EmployeeNodeProps {
  employee: Employee;
  index: number;
}

export function EmployeeNode({ employee, index }: EmployeeNodeProps) {
  const [expanded, setExpanded] = useState(false);
  const sendSignal = useSendSignal();
  const status = statusConfig[employee.status] || statusConfig.active;

  const handleSignal = (type: string) => {
    sendSignal.mutate({
      targetSubdomain: employee.subdomain,
      type,
      data:
        type === "work_completion"
          ? { hoursLogged: 8, description: "Manual trigger" }
          : type === "time_based"
            ? { period: "monthly" }
            : {},
    });
  };

  // Extract just the subdomain label (e.g., "alice" from "alice.acme.eth")
  const label = employee.subdomain.split(".")[0];

  return (
    <div
      style={{ animationDelay: `${index * 60}ms` }}
      className="animate-fade-in-up"
    >
      <div
        onClick={() => setExpanded(!expanded)}
        className={`
          group relative rounded-2xl border cursor-pointer
          transition-all duration-300 ease-out
          ${expanded
            ? "border-[oklch(0.7_0.15_270_/_0.3)] bg-[oklch(0.2_0.02_270_/_0.5)] shadow-[0_0_30px_oklch(0.7_0.15_270_/_0.08)]"
            : "border-[oklch(1_0_0_/_0.08)] bg-[oklch(1_0_0_/_0.03)] hover:border-[oklch(1_0_0_/_0.15)] hover:bg-[oklch(1_0_0_/_0.05)]"
          }
          hover:translate-y-[-2px] hover:shadow-lg
        `}
      >
        {/* Collapsed view */}
        <div className="p-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`h-2.5 w-2.5 rounded-full ${status.color} ${employee.status === "active" ? "animate-pulse" : ""}`} />
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-base font-semibold text-foreground">{label}</span>
                <span className="font-mono text-sm text-muted-foreground opacity-50">.{employee.subdomain.split(".").slice(1).join(".")}</span>
              </div>
              <span className="text-sm text-muted-foreground">{employee.role}</span>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <span className="text-xs uppercase tracking-wider text-muted-foreground/60">{employee.type}</span>
            <span className="font-mono text-sm text-foreground">
              ${employee.payRate.toLocaleString()}
              <span className="text-muted-foreground/50">{payLabel[employee.payStructure]}</span>
            </span>
            <svg
              className={`h-4 w-4 text-muted-foreground/40 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>
        </div>

        {/* Expanded detail */}
        <div
          className={`
            transition-all duration-300 ease-out overflow-hidden
            ${expanded ? "max-h-[400px] opacity-100" : "max-h-0 opacity-0"}
          `}
        >
          <div className="px-5 pb-5 border-t border-[oklch(1_0_0_/_0.06)] pt-4">
            <div className="grid grid-cols-3 gap-6 mb-5">
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground/50 mb-1">Status</div>
                <div className="flex items-center gap-2">
                  <div className={`h-1.5 w-1.5 rounded-full ${status.color}`} />
                  <span className="text-sm">{status.label}</span>
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground/50 mb-1">Jurisdiction</div>
                <span className="text-sm">{employee.jurisdiction}</span>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground/50 mb-1">Since</div>
                <span className="text-sm">{employee.startDate}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 mb-5">
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground/50 mb-1">Total Paid</div>
                <span className="font-mono text-lg font-semibold">${employee.totalPaid.toLocaleString()}</span>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground/50 mb-1">Last Payment</div>
                <span className="font-mono text-sm">
                  {employee.lastPaymentAmount ? `$${employee.lastPaymentAmount.toLocaleString()}` : "None"}
                </span>
                {employee.lastPaymentDate && (
                  <div className="text-xs text-muted-foreground/40 mt-0.5">{employee.lastPaymentDate}</div>
                )}
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground/50 mb-1">Wallet</div>
                <span className="font-mono text-xs text-muted-foreground">
                  {employee.address.slice(0, 6)}...{employee.address.slice(-4)}
                </span>
              </div>
            </div>

            {/* Signal triggers */}
            <div className="flex gap-2">
              {["work_completion", "time_based", "financial"].map((type) => (
                <button
                  key={type}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSignal(type);
                  }}
                  disabled={sendSignal.isPending}
                  className="
                    px-3 py-1.5 rounded-lg text-xs font-medium
                    bg-[oklch(1_0_0_/_0.06)] text-muted-foreground
                    hover:bg-[oklch(0.7_0.15_270_/_0.15)] hover:text-foreground
                    transition-all duration-200
                    disabled:opacity-40
                  "
                >
                  {type === "work_completion" ? "Work Signal" : type === "time_based" ? "Pay Cycle" : "Financial"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
