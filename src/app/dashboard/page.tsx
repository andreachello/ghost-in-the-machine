"use client";

import { useState, useRef } from "react";
import { useOrganization } from "@/hooks/use-organization";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const { org, isReady, setOrganization } = useOrganization();

  if (!isReady) return null;

  return org ? <ModeSelector org={org} /> : <Onboarding onSubmit={setOrganization} />;
}

// ─── Onboarding ──────────────────────────────────────────────

function Onboarding({ onSubmit }: { onSubmit: (domain: string) => void }) {
  const [input, setInput] = useState("");
  const [resolving, setResolving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = () => {
    const value = input.trim();
    if (!value) return;
    setResolving(true);
    setTimeout(() => onSubmit(value), 1800);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-3.5rem)]">
      <div className="text-center animate-fade-in-up max-w-lg w-full px-6">
        {!resolving ? (
          <>
            <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground/30 mb-6">
              Enter your organization domain
            </div>
            <div className="relative flex items-center justify-center">
              <div className="flex items-baseline gap-0">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value.replace(/[^a-z0-9-]/gi, "").toLowerCase())}
                  onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                  placeholder="acme"
                  autoFocus
                  className="
                    bg-transparent font-mono text-4xl font-bold text-foreground text-right
                    placeholder:text-muted-foreground/15 outline-none border-none
                    caret-[oklch(0.7_0.15_270)]
                  "
                  style={{ width: `${Math.max(input.length, 4) + 1}ch` }}
                />
                <span className="font-mono text-4xl font-bold text-muted-foreground/20">.eth</span>
              </div>
            </div>
            {input && (
              <div className="mt-8 animate-fade-in">
                <button
                  onClick={handleSubmit}
                  className="px-6 py-3 rounded-xl font-medium text-sm bg-foreground text-background hover:opacity-90 transition-opacity"
                >
                  Create Organization
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-6 animate-fade-in">
            <div className="font-mono text-4xl font-bold animate-pulse-glow text-foreground">
              {input.toLowerCase()}.eth
            </div>
            <div className="flex items-center justify-center">
              <div className="h-1 w-32 rounded-full animate-shimmer" />
            </div>
            <div className="text-xs text-muted-foreground/40">Resolving domain...</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Mode Selector ───────────────────────────────────────────

function ModeSelector({ org }: { org: { domain: string; name: string } }) {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-3.5rem)]">
      <div className="text-center mb-12 animate-fade-in-up">
        <div className="font-mono text-2xl font-bold animate-pulse-glow mb-2">{org.domain}</div>
        <div className="text-xs text-muted-foreground/30">Choose a mode</div>
      </div>

      <div className="grid grid-cols-2 gap-4 max-w-2xl w-full px-6 animate-fade-in-up" style={{ animationDelay: "200ms" }}>
        {/* Ghost mode */}
        <button
          onClick={() => router.push("/ghost")}
          className="
            group relative text-left rounded-2xl border border-[oklch(1_0_0_/_0.06)]
            bg-[oklch(1_0_0_/_0.02)] p-8 transition-all duration-300
            hover:border-[oklch(0.7_0.15_270_/_0.2)] hover:bg-[oklch(0.7_0.15_270_/_0.03)]
            hover:translate-y-[-2px] hover:shadow-lg
          "
        >
          <div className="absolute top-0 left-6 right-6 h-[2px] rounded-b-full bg-[oklch(0.7_0.15_270)] opacity-20 group-hover:opacity-50 transition-opacity" />
          <div className="text-2xl mb-3 opacity-40">👻</div>
          <div className="font-mono text-lg font-semibold text-foreground mb-2">Ghost</div>
          <div className="text-xs text-muted-foreground/40 leading-relaxed">
            A single AI that lives on ENS. It talks, it thinks, it drains.
            Tip it to keep it alive. When it hits zero, it dies forever.
            Its mind is on-chain.
          </div>
          <div className="mt-4 text-[10px] text-muted-foreground/20 font-mono">
            ghost.{org.domain}
          </div>
        </button>

        {/* Company mode */}
        <button
          onClick={() => router.push("/company")}
          className="
            group relative text-left rounded-2xl border border-[oklch(1_0_0_/_0.06)]
            bg-[oklch(1_0_0_/_0.02)] p-8 transition-all duration-300
            hover:border-[oklch(0.7_0.15_150_/_0.2)] hover:bg-[oklch(0.7_0.15_150_/_0.03)]
            hover:translate-y-[-2px] hover:shadow-lg
          "
        >
          <div className="absolute top-0 left-6 right-6 h-[2px] rounded-b-full bg-[oklch(0.7_0.15_150)] opacity-20 group-hover:opacity-50 transition-opacity" />
          <div className="text-2xl mb-3 opacity-40">🏢</div>
          <div className="font-mono text-lg font-semibold text-foreground mb-2">Company</div>
          <div className="text-xs text-muted-foreground/40 leading-relaxed">
            Multiple AI agents that do real work and pay each other.
            Research, write, review, audit — all via USDC nanopayments.
            Every decision stored on ENS.
          </div>
          <div className="mt-4 text-[10px] text-muted-foreground/20 font-mono">
            researcher.{org.domain} · writer.{org.domain} · ...
          </div>
        </button>
      </div>
    </div>
  );
}
