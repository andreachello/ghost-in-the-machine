"use client";

interface EconomyPulseProps {
  totalCredits: number;
  velocity: number;
  atRisk: number;
  totalTx: number;
  agentCount: number;
}

export function EconomyPulse({ totalCredits, velocity, atRisk, totalTx, agentCount }: EconomyPulseProps) {
  return (
    <div className="flex items-center gap-6">
      <div className="flex items-center gap-2">
        <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground/40">Economy</span>
      </div>

      <div className="flex items-center gap-5">
        <Stat label="Circulation" value={`${totalCredits.toLocaleString()}c`} />
        <Stat label="Velocity" value={`${velocity}c/hr`} />
        <Stat label="Agents" value={String(agentCount)} />
        <Stat label="Txns (24h)" value={String(totalTx)} />
        {atRisk > 0 && (
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            <span className="text-[10px] text-amber-400/70 font-medium">{atRisk} at risk</span>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="font-mono text-xs font-semibold text-foreground/70">{value}</span>
      <span className="text-[9px] text-muted-foreground/30">{label}</span>
    </div>
  );
}
