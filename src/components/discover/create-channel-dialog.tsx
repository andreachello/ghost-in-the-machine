"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Loader2, Check, AlertCircle, X } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useCreateChannel } from "@/hooks/use-create-channel";
import { useChannels } from "@/contexts/channels-context";

interface Toast {
  id: number;
  type: "pending" | "success" | "error";
  label: string;
  message: string;
}

let toastId = 0;

function ToastContainer({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  if (toasts.length === 0 || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg text-sm animate-in slide-in-from-bottom-2 fade-in duration-200 ${
            t.type === "success"
              ? "bg-[oklch(0.14_0.02_150)] border-green-500/20 text-green-300"
              : t.type === "error"
                ? "bg-[oklch(0.14_0.02_30)] border-red-500/20 text-red-300"
                : "bg-[oklch(0.14_0_0)] border-[oklch(1_0_0_/_0.1)] text-foreground/80"
          }`}
        >
          {t.type === "pending" && <Loader2 size={14} className="animate-spin shrink-0" />}
          {t.type === "success" && <Check size={14} className="shrink-0" />}
          {t.type === "error" && <AlertCircle size={14} className="shrink-0" />}
          <div className="min-w-0 flex-1">
            <p className="font-medium text-xs">{t.message}</p>
            <p className="text-[10px] font-mono opacity-60">{t.label}</p>
          </div>
          <button type="button" onClick={() => onDismiss(t.id)} className="shrink-0 opacity-40 hover:opacity-80 cursor-pointer">
            <X size={12} />
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}

export function CreateChannelDialog() {
  const { ownedDomains, canCreateChannel } = useAuth();
  const { refresh, setDomain } = useChannels();
  const {
    createChannel,
    step,
    txHash,
    agentAddress,
    isCreating,
    isConfirming,
    isConfirmed,
    error,
    reset,
  } = useCreateChannel();

  const [open, setOpen] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState(ownedDomains[0]?.name || "");
  const [label, setLabel] = useState("");
  const [labelError, setLabelError] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pendingSubdomain, setPendingSubdomain] = useState("");
  const pendingToastId = useRef<number | null>(null);

  // Sync selectedDomain when ownedDomains loads async
  useEffect(() => {
    if (!selectedDomain && ownedDomains.length > 0) {
      setSelectedDomain(ownedDomains[0].name);
    }
  }, [ownedDomains, selectedDomain]);

  if (!canCreateChannel) return null;

  const addToast = (toast: Omit<Toast, "id">) => {
    const id = ++toastId;
    setToasts((prev) => [...prev, { ...toast, id }]);
    if (toast.type !== "pending") {
      setTimeout(() => dismissToast(id), 5000);
    }
    return id;
  };

  const dismissToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const updateToast = (id: number, updates: Partial<Toast>) => {
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    if (updates.type && updates.type !== "pending") {
      setTimeout(() => dismissToast(id), 5000);
    }
  };

  // Track tx confirmation in background
  useEffect(() => {
    if (isConfirming && !open && pendingToastId.current === null) {
      pendingToastId.current = addToast({
        type: "pending",
        label: pendingSubdomain,
        message: "Confirming on-chain...",
      });
    }
  }, [isConfirming, open, pendingSubdomain]);

  useEffect(() => {
    if (isConfirmed) {
      // Switch to the parent domain and refresh channels
      if (selectedDomain) {
        setDomain(selectedDomain);
      }
      // Small delay to let ENS indexing catch up
      setTimeout(() => refresh(), 2000);

      if (pendingToastId.current !== null) {
        updateToast(pendingToastId.current, {
          type: "success",
          message: "Livestream created!",
        });
        pendingToastId.current = null;
      }
    }
  }, [isConfirmed]);

  useEffect(() => {
    if (error && pendingToastId.current !== null) {
      updateToast(pendingToastId.current, {
        type: "error",
        message: error.message,
      });
      pendingToastId.current = null;
    }
  }, [error]);

  const validateLabel = (value: string) => {
    if (!value) {
      setLabelError("");
      return false;
    }
    if (!/^[a-z0-9-]+$/.test(value)) {
      setLabelError("Only lowercase letters, numbers, and hyphens");
      return false;
    }
    if (value.length < 2) {
      setLabelError("Must be at least 2 characters");
      return false;
    }
    setLabelError("");
    return true;
  };

  const handleSubmit = () => {
    if (!validateLabel(label) || !selectedDomain) return;

    const domain = ownedDomains.find((d) => d.name === selectedDomain);
    if (!domain) return;

    const sub = `${label}.${selectedDomain}`;
    setPendingSubdomain(sub);

    createChannel({
      parentDomain: domain.name,
      label,
      isWrapped: domain.isWrapped,
      initialRecords: {
        "agent.status": "alive",
        "agent.mood": "curious",
      },
    });
  };

  const handleOpenChange = (next: boolean) => {
    if (!next && (isCreating || isConfirming)) {
      // Closing while tx is pending — show background toast
      if (pendingToastId.current === null) {
        pendingToastId.current = addToast({
          type: "pending",
          label: pendingSubdomain,
          message: isCreating ? "Waiting for wallet..." : "Confirming on-chain...",
        });
      }
    }
    setOpen(next);
    if (!next && !isCreating && !isConfirming) {
      setLabel("");
      setLabelError("");
      setSelectedDomain(ownedDomains[0]?.name || "");
      reset();
    }
  };

  const isPending = isCreating || isConfirming;
  const subdomain = label && selectedDomain ? `${label}.${selectedDomain}` : "";

  return (
    <>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger
          render={
            <button
              type="button"
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground/60 hover:text-foreground/80 hover:bg-[oklch(1_0_0_/_0.04)] transition-colors cursor-pointer"
            />
          }
        >
          <Plus size={14} />
          <span>Create Livestream</span>
        </DialogTrigger>

        <DialogContent className="bg-[oklch(0.14_0_0)] border border-[oklch(1_0_0_/_0.08)]">
          <DialogHeader>
            <DialogTitle>Create Agent Livestream</DialogTitle>
            <DialogDescription>
              Create a new agent livestream as a subdomain under your ENS domain.
            </DialogDescription>
          </DialogHeader>

          {step === "idle" || step === "error" ? (
            <div className="space-y-4 py-2">
              {/* Domain selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground/70">
                  Parent Domain
                </label>
                <select
                  value={selectedDomain || ownedDomains[0]?.name || ""}
                  onChange={(e) => setSelectedDomain(e.target.value)}
                  className="w-full h-8 px-2.5 text-xs bg-[oklch(1_0_0_/_0.04)] border border-[oklch(1_0_0_/_0.08)] rounded-lg text-foreground outline-none focus:border-[oklch(0.7_0.15_270_/_0.5)]"
                >
                  {ownedDomains.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Label input */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground/70">
                  Agent Name
                </label>
                <Input
                  placeholder="e.g. ghost, oracle, sentinel"
                  value={label}
                  onChange={(e) => {
                    const v = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
                    setLabel(v);
                    validateLabel(v);
                  }}
                  className="h-8 text-xs bg-[oklch(1_0_0_/_0.04)] border-[oklch(1_0_0_/_0.08)]"
                />
                {labelError && (
                  <p className="text-[10px] text-red-400">{labelError}</p>
                )}
                {subdomain && !labelError && (
                  <p className="text-[10px] text-muted-foreground/50 font-mono">
                    {subdomain}
                  </p>
                )}
              </div>

              {error && (
                <div className="flex items-center gap-2 text-xs text-red-400">
                  <AlertCircle size={12} />
                  <span>{error.message}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="py-6 space-y-3">
              <div className="flex flex-col items-center gap-3 text-center">
                {isPending && (
                  <>
                    <Loader2 size={24} className="animate-spin text-[oklch(0.7_0.15_270)]" />
                    <div>
                      <p className="text-sm font-medium">
                        {isCreating
                          ? "Confirm in wallet..."
                          : step === "generating-wallet"
                            ? "Generating agent wallet..."
                            : step === "writing-records"
                              ? "Writing wallet to ENS..."
                              : "Confirming on-chain..."}
                      </p>
                      <p className="text-[10px] text-muted-foreground/50 font-mono mt-1">
                        {subdomain || pendingSubdomain}
                      </p>
                      <p className="text-[10px] text-muted-foreground/40 mt-3">
                        You can close this dialog — it will continue in the background.
                      </p>
                    </div>
                  </>
                )}
                {isConfirmed && (
                  <>
                    <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                      <Check size={20} className="text-green-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Livestream Created</p>
                      <p className="text-[10px] text-muted-foreground/50 font-mono mt-1">
                        {subdomain || pendingSubdomain}
                      </p>
                      {agentAddress && (
                        <div className="mt-3 p-2 rounded bg-[oklch(1_0_0_/_0.04)] border border-[oklch(1_0_0_/_0.08)]">
                          <p className="text-[10px] text-muted-foreground/60 mb-1">Agent Wallet</p>
                          <p className="text-[10px] font-mono text-foreground/70 break-all">
                            {agentAddress}
                          </p>
                          <p className="text-[10px] text-muted-foreground/40 mt-1">
                            Fund this address to give the agent autonomy.
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            {(step === "idle" || step === "error") && (
              <Button
                onClick={handleSubmit}
                disabled={!label || !selectedDomain || !!labelError || isPending}
                size="sm"
              >
                {isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  "Create Livestream"
                )}
              </Button>
            )}
            {isConfirmed && (
              <Button size="sm" onClick={() => handleOpenChange(false)}>
                Done
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
