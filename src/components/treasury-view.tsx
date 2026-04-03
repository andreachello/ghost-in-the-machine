"use client";

import { useState, useEffect, useRef } from "react";
import { useEmployees, usePayments } from "@/hooks/use-store-data";

export function TreasuryView() {
  const { data: employees = [] } = useEmployees();
  const { data: payments = [] } = usePayments();
  const [balance, setBalance] = useState<number | null>(null);
  const [mintAmount, setMintAmount] = useState("");
  const [minting, setMinting] = useState(false);
  const [mintResult, setMintResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const displayedBalance = useAnimatedNumber(balance ?? 0);

  // Fetch balance
  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const res = await fetch("/api/treasury/balance");
        if (res.ok) {
          const data = await res.json();
          setBalance(Number(data.formatted));
        }
      } catch { /* ignore */ }
    };
    fetchBalance();
    const interval = setInterval(fetchBalance, 10000);
    return () => clearInterval(interval);
  }, []);

  const totalPaid = payments
    .filter((p) => p.status === "executed")
    .reduce((sum, p) => sum + p.amount, 0);

  const monthlyObligations = employees
    .filter((e) => e.status === "active")
    .reduce((sum, e) => {
      if (e.payStructure === "monthly") return sum + e.payRate;
      if (e.payStructure === "hourly") return sum + e.payRate * 160;
      return sum;
    }, 0);

  const runway = monthlyObligations > 0 && balance ? Math.floor((balance / monthlyObligations) * 10) / 10 : null;

  const handleMint = async () => {
    if (!mintAmount || Number(mintAmount) <= 0) return;
    setMinting(true);
    setMintResult(null);
    try {
      const res = await fetch("/api/treasury/balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(mintAmount) }),
      });
      if (res.ok) {
        setMintResult({ ok: true, msg: `Minted ${mintAmount} USDC` });
        setMintAmount("");
        // Refresh balance
        const balRes = await fetch("/api/treasury/balance");
        if (balRes.ok) {
          const data = await balRes.json();
          setBalance(Number(data.formatted));
        }
      } else {
        setMintResult({ ok: false, msg: "Mint failed" });
      }
    } catch {
      setMintResult({ ok: false, msg: "Network error" });
    }
    setMinting(false);
  };

  return (
    <div className="animate-fade-in space-y-8">
      {/* Balance */}
      <div className="text-center py-8">
        <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground/40 mb-3">USDC Balance</div>
        <div className="font-mono text-5xl font-bold text-foreground animate-count-pulse">
          ${displayedBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-6">
        <div className="text-center">
          <div className="text-xs uppercase tracking-wider text-muted-foreground/40 mb-1">Monthly Obligations</div>
          <div className="font-mono text-lg text-foreground">${monthlyObligations.toLocaleString()}</div>
        </div>
        <div className="text-center">
          <div className="text-xs uppercase tracking-wider text-muted-foreground/40 mb-1">Total Paid Out</div>
          <div className="font-mono text-lg text-foreground">${totalPaid.toLocaleString()}</div>
        </div>
        <div className="text-center">
          <div className="text-xs uppercase tracking-wider text-muted-foreground/40 mb-1">Runway</div>
          <div className="font-mono text-lg text-foreground">{runway ? `${runway} mo` : "—"}</div>
        </div>
      </div>

      {/* Mint */}
      <div className="flex items-center gap-3 max-w-md mx-auto">
        <div className="flex-1 relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground/40 font-mono">$</span>
          <input
            type="number"
            placeholder="0"
            value={mintAmount}
            onChange={(e) => setMintAmount(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleMint()}
            className="
              w-full bg-[oklch(1_0_0_/_0.05)] rounded-xl pl-7 pr-3 py-3 text-sm font-mono
              text-foreground placeholder:text-muted-foreground/20
              border border-[oklch(1_0_0_/_0.08)] outline-none
              focus:border-[oklch(0.7_0.15_270_/_0.3)] transition-colors
            "
          />
        </div>
        <button
          onClick={handleMint}
          disabled={minting || !mintAmount}
          className="
            px-5 py-3 rounded-xl text-sm font-medium
            bg-foreground text-background
            hover:opacity-90 transition-opacity
            disabled:opacity-30 disabled:cursor-not-allowed
            whitespace-nowrap
          "
        >
          {minting ? "Minting..." : "Mint Test USDC"}
        </button>
      </div>
      {mintResult && (
        <div className={`text-center text-sm animate-fade-in ${mintResult.ok ? "text-emerald-400" : "text-red-400"}`}>
          {mintResult.msg}
        </div>
      )}
    </div>
  );
}

function useAnimatedNumber(target: number, duration = 600): number {
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const start = prevRef.current;
    const diff = target - start;
    if (Math.abs(diff) < 0.01) {
      setDisplay(target);
      prevRef.current = target;
      return;
    }
    const startTime = performance.now();
    let raf: number;
    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + diff * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(animate);
      } else {
        prevRef.current = target;
      }
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return display;
}
