"use client";

import { useState, useRef, useEffect } from "react";
import { useRegisterEmployee } from "@/hooks/use-store-data";

interface AddEmployeeFormProps {
  orgDomain: string;
}

type Stage = "idle" | "naming" | "details" | "submitting";

export function AddEmployeeForm({ orgDomain }: AddEmployeeFormProps) {
  const [stage, setStage] = useState<Stage>("idle");
  const [label, setLabel] = useState("");
  const [form, setForm] = useState({
    address: "",
    role: "",
    type: "contractor",
    payStructure: "monthly",
    payRate: "",
    jurisdiction: "US",
  });
  const registerMutation = useRegisterEmployee();
  const inputRef = useRef<HTMLInputElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (stage === "naming" && inputRef.current) {
      inputRef.current.focus();
    }
  }, [stage]);

  const handleNameSubmit = () => {
    if (label.trim()) {
      setStage("details");
    }
  };

  const handleSubmit = async () => {
    if (!label.trim() || !form.address || !form.role || !form.payRate) return;
    setStage("submitting");
    try {
      await registerMutation.mutateAsync({
        parentDomain: orgDomain,
        label: label.trim().toLowerCase(),
        address: form.address,
        role: form.role,
        type: form.type,
        payStructure: form.payStructure,
        payRate: Number(form.payRate),
        payCurrency: "USDC",
        jurisdiction: form.jurisdiction,
        startDate: new Date().toISOString().split("T")[0],
      });
      // Reset
      setLabel("");
      setForm({ address: "", role: "", type: "contractor", payStructure: "monthly", payRate: "", jurisdiction: "US" });
      setStage("idle");
    } catch {
      setStage("details");
    }
  };

  const reset = () => {
    setLabel("");
    setForm({ address: "", role: "", type: "contractor", payStructure: "monthly", payRate: "", jurisdiction: "US" });
    setStage("idle");
  };

  if (stage === "idle") {
    return (
      <button
        onClick={() => setStage("naming")}
        className="
          w-full rounded-2xl border-2 border-dashed border-[oklch(1_0_0_/_0.08)]
          py-5 text-muted-foreground/40 text-sm font-medium
          hover:border-[oklch(0.7_0.15_270_/_0.2)] hover:text-muted-foreground/60
          hover:bg-[oklch(0.7_0.15_270_/_0.03)]
          transition-all duration-300
        "
      >
        + Add subdomain
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-[oklch(0.7_0.15_270_/_0.2)] bg-[oklch(0.7_0.15_270_/_0.03)] animate-scale-in">
      {/* Name input */}
      <div className="p-5">
        <div className="flex items-center gap-1">
          <input
            ref={inputRef}
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value.replace(/[^a-z0-9-]/gi, "").toLowerCase())}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleNameSubmit();
              if (e.key === "Escape") reset();
            }}
            placeholder="name"
            disabled={stage !== "naming"}
            className="
              bg-transparent font-mono text-lg font-semibold text-foreground
              placeholder:text-muted-foreground/30
              outline-none border-none w-auto min-w-[60px]
              disabled:opacity-70
            "
            style={{ width: `${Math.max(label.length, 4) + 1}ch` }}
          />
          <span className="font-mono text-lg text-muted-foreground/40">.{orgDomain}</span>
        </div>

        {stage === "naming" && label && (
          <div className="mt-2 flex gap-2 animate-fade-in">
            <button
              onClick={handleNameSubmit}
              className="text-xs px-3 py-1 rounded-lg bg-foreground text-background font-medium hover:opacity-90 transition-opacity"
            >
              Next
            </button>
            <button
              onClick={reset}
              className="text-xs px-3 py-1 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Detail fields */}
      {(stage === "details" || stage === "submitting") && (
        <div ref={detailRef} className="px-5 pb-5 border-t border-[oklch(1_0_0_/_0.06)] pt-4 animate-slide-down">
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground/50 mb-1 block">Wallet Address</label>
              <input
                type="text"
                placeholder="0x..."
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="
                  w-full bg-[oklch(1_0_0_/_0.05)] rounded-lg px-3 py-2 text-sm font-mono
                  text-foreground placeholder:text-muted-foreground/30
                  border border-[oklch(1_0_0_/_0.08)] outline-none
                  focus:border-[oklch(0.7_0.15_270_/_0.3)] transition-colors
                "
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground/50 mb-1 block">Role</label>
              <input
                type="text"
                placeholder="engineer"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="
                  w-full bg-[oklch(1_0_0_/_0.05)] rounded-lg px-3 py-2 text-sm
                  text-foreground placeholder:text-muted-foreground/30
                  border border-[oklch(1_0_0_/_0.08)] outline-none
                  focus:border-[oklch(0.7_0.15_270_/_0.3)] transition-colors
                "
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3 mb-4">
            <div>
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground/50 mb-1 block">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="
                  w-full bg-[oklch(1_0_0_/_0.05)] rounded-lg px-3 py-2 text-sm
                  text-foreground border border-[oklch(1_0_0_/_0.08)] outline-none
                  focus:border-[oklch(0.7_0.15_270_/_0.3)] transition-colors
                "
              >
                <option value="contractor">Contractor</option>
                <option value="employee">Employee</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground/50 mb-1 block">Pay</label>
              <select
                value={form.payStructure}
                onChange={(e) => setForm({ ...form, payStructure: e.target.value })}
                className="
                  w-full bg-[oklch(1_0_0_/_0.05)] rounded-lg px-3 py-2 text-sm
                  text-foreground border border-[oklch(1_0_0_/_0.08)] outline-none
                  focus:border-[oklch(0.7_0.15_270_/_0.3)] transition-colors
                "
              >
                <option value="monthly">Monthly</option>
                <option value="hourly">Hourly</option>
                <option value="milestone">Milestone</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground/50 mb-1 block">Rate (USDC)</label>
              <input
                type="number"
                placeholder="5000"
                value={form.payRate}
                onChange={(e) => setForm({ ...form, payRate: e.target.value })}
                className="
                  w-full bg-[oklch(1_0_0_/_0.05)] rounded-lg px-3 py-2 text-sm font-mono
                  text-foreground placeholder:text-muted-foreground/30
                  border border-[oklch(1_0_0_/_0.08)] outline-none
                  focus:border-[oklch(0.7_0.15_270_/_0.3)] transition-colors
                "
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground/50 mb-1 block">Jurisdiction</label>
              <input
                type="text"
                placeholder="US"
                maxLength={2}
                value={form.jurisdiction}
                onChange={(e) => setForm({ ...form, jurisdiction: e.target.value.toUpperCase() })}
                className="
                  w-full bg-[oklch(1_0_0_/_0.05)] rounded-lg px-3 py-2 text-sm
                  text-foreground placeholder:text-muted-foreground/30
                  border border-[oklch(1_0_0_/_0.08)] outline-none
                  focus:border-[oklch(0.7_0.15_270_/_0.3)] transition-colors
                "
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleSubmit}
              disabled={stage === "submitting" || !form.address || !form.role || !form.payRate}
              className="
                px-4 py-2 rounded-lg text-sm font-medium
                bg-foreground text-background
                hover:opacity-90 transition-opacity
                disabled:opacity-30 disabled:cursor-not-allowed
              "
            >
              {stage === "submitting" ? (
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full border-2 border-background/30 border-t-background animate-spin" />
                  Registering...
                </span>
              ) : (
                `Register ${label}.${orgDomain}`
              )}
            </button>
            <button
              onClick={reset}
              disabled={stage === "submitting"}
              className="px-4 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
