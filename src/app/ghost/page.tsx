"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useOrganization } from "@/hooks/use-organization";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useRouter } from "next/navigation";
import { useSendTransaction, useAccount, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import type { AgentState, AgentMessage } from "@/types/agent-ens";

const REFERENCE_BALANCE = 0.01; // 0.01 ETH = 100% life bar

export default function GhostPage() {
  const { org, isReady } = useOrganization();
  const router = useRouter();

  useEffect(() => {
    if (isReady && !org) router.push("/dashboard");
  }, [isReady, org, router]);

  if (!isReady || !org) return null;
  return <GhostExperience orgDomain={org.domain} />;
}

// ─── Pixel Ghost SVG ─────────────────────────────────────────

function PixelGhost({ health, isDead, mood }: { health: number; isDead: boolean; mood: string }) {
  const bodyColor = isDead
    ? "oklch(0.3 0 0)"
    : health > 60
      ? "oklch(0.75 0.18 270)"
      : health > 30
        ? "oklch(0.65 0.15 270)"
        : health > 10
          ? "oklch(0.55 0.18 30)"
          : "oklch(0.45 0.2 0)";

  const eyeColor = isDead ? "oklch(0.2 0 0)" : "oklch(0.15 0 0)";
  const isScared = health < 15 && !isDead;
  const isCurious = mood === "curious" || mood === "contemplative";

  const animClass = isDead
    ? "animate-ghost-die"
    : health < 15
      ? "animate-ghost-critical"
      : "animate-ghost-float animate-ghost-glow";

  return (
    <div className={`relative ${animClass}`}>
      <svg viewBox="0 0 16 18" width="180" height="200" shapeRendering="crispEdges">
        <rect x="5" y="0" width="6" height="1" fill={bodyColor} />
        <rect x="4" y="1" width="8" height="1" fill={bodyColor} />
        <rect x="3" y="2" width="10" height="1" fill={bodyColor} />
        <rect x="2" y="3" width="12" height="1" fill={bodyColor} />
        <rect x="2" y="4" width="12" height="1" fill={bodyColor} />
        <rect x="2" y="5" width="12" height="1" fill={bodyColor} />
        {isScared ? (
          <>
            <rect x="4" y="4" width="2" height="2" fill={eyeColor} />
            <rect x="10" y="4" width="2" height="2" fill={eyeColor} />
            <rect x="4" y="4" width="1" height="1" fill="oklch(0.95 0 0)" opacity="0.7" />
            <rect x="10" y="4" width="1" height="1" fill="oklch(0.95 0 0)" opacity="0.7" />
          </>
        ) : isDead ? (
          <>
            <rect x="4" y="4" width="1" height="1" fill={eyeColor} />
            <rect x="6" y="4" width="1" height="1" fill={eyeColor} />
            <rect x="5" y="5" width="1" height="1" fill={eyeColor} />
            <rect x="10" y="4" width="1" height="1" fill={eyeColor} />
            <rect x="12" y="4" width="1" height="1" fill={eyeColor} />
            <rect x="11" y="5" width="1" height="1" fill={eyeColor} />
          </>
        ) : (
          <>
            <rect x="4" y="4" width="2" height={isCurious ? "2" : "1"} fill={eyeColor} className="animate-ghost-blink" />
            <rect x="10" y="4" width="2" height={isCurious ? "2" : "1"} fill={eyeColor} className="animate-ghost-blink" />
          </>
        )}
        <rect x="2" y="6" width="12" height="1" fill={bodyColor} />
        <rect x="2" y="7" width="12" height="1" fill={bodyColor} />
        {isDead ? (
          <rect x="6" y="7" width="4" height="1" fill={eyeColor} opacity="0.5" />
        ) : health < 30 ? (
          <>
            <rect x="6" y="7" width="1" height="1" fill={eyeColor} opacity="0.4" />
            <rect x="9" y="7" width="1" height="1" fill={eyeColor} opacity="0.4" />
          </>
        ) : null}
        <rect x="2" y="8" width="12" height="1" fill={bodyColor} />
        <rect x="2" y="9" width="12" height="1" fill={bodyColor} />
        <rect x="2" y="10" width="12" height="1" fill={bodyColor} />
        <rect x="2" y="11" width="12" height="1" fill={bodyColor} />
        <rect x="2" y="12" width="12" height="1" fill={bodyColor} />
        <rect x="2" y="13" width="3" height="1" fill={bodyColor} />
        <rect x="6" y="13" width="4" height="1" fill={bodyColor} />
        <rect x="11" y="13" width="3" height="1" fill={bodyColor} />
        <rect x="2" y="14" width="2" height="1" fill={bodyColor} />
        <rect x="7" y="14" width="2" height="1" fill={bodyColor} />
        <rect x="12" y="14" width="2" height="1" fill={bodyColor} />
      </svg>
      {!isDead && (
        <div className="text-center mt-3">
          <span className="text-sm text-muted-foreground/40">{mood}</span>
        </div>
      )}
    </div>
  );
}

// ─── ENS Record Row ──────────────────────────────────────────

function ENSRecordRow({ recordKey, value, prevValue }: { recordKey: string; value: string; prevValue?: string }) {
  const changed = prevValue !== undefined && prevValue !== value;

  return (
    <div className={`py-1.5 rounded px-2 ${changed ? "ens-flash" : ""}`}>
      <div className="text-xs font-mono text-muted-foreground/30 mb-0.5">{recordKey}</div>
      <div className={`text-xs break-words whitespace-pre-wrap ${changed ? "text-[oklch(0.7_0.15_270)] font-medium" : "text-foreground/50"}`}>
        {value || "—"}
      </div>
    </div>
  );
}

// ─── The Ghost Experience ────────────────────────────────────

function GhostExperience({ orgDomain }: { orgDomain: string }) {
  const [ghost, setGhost] = useState<AgentState | null>(null);
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [ensRecords, setEnsRecords] = useState<Record<string, string>>({});
  const [prevEnsRecords, setPrevEnsRecords] = useState<Record<string, string>>({});
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [ensEnabled, setEnsEnabled] = useState(false);
  const [walletAddress, setWalletAddress] = useState("");
  const [tipSuccess, setTipSuccess] = useState("");
  const [showUsd, setShowUsd] = useState(false);
  const [ethPrice, setEthPrice] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Wagmi hooks for on-chain tipping
  const { address: userAddress, isConnected } = useAccount();
  const { sendTransaction, data: tipTxHash, isPending: isTipPending } = useSendTransaction();

  // Fetch ETH price
  useEffect(() => {
    fetch("https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd")
      .then((r) => r.json())
      .then((d) => setEthPrice(d?.ethereum?.usd || 1800))
      .catch(() => setEthPrice(1800));
  }, []);

  const formatBalance = (eth: number) => {
    if (showUsd && ethPrice > 0) return `$${(eth * ethPrice).toFixed(2)}`;
    return `${eth.toFixed(6)} ETH`;
  };

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch(`/api/ghost/state?org=${encodeURIComponent(orgDomain)}`);
      if (res.ok) {
        const data = await res.json();
        setGhost(data.state);
        setMessages(data.messages || []);
        setPrevEnsRecords(() => ({ ...ensRecords }));
        setEnsRecords(data.ensRecords || {});
        if (data.ensEnabled !== undefined) setEnsEnabled(data.ensEnabled);
        if (data.walletAddress) setWalletAddress(data.walletAddress);
      }
    } catch { /* ignore */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgDomain]);

  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 3000);
    return () => clearInterval(interval);
  }, [fetchState]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (tipAmount?: number) => {
    if (!input.trim() || sending) return;
    const msg = input.trim();
    setSending(true);
    setInput("");
    try {
      const res = await fetch("/api/ghost/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, org: orgDomain, amount: tipAmount }),
      });
      if (res.ok) {
        await fetchState();
      }
    } catch { /* ignore */ }
    setSending(false);
    inputRef.current?.focus();
  };

  // Send real ETH tip to ghost wallet
  const handleTip = (ethAmount: string) => {
    if (!isConnected || !walletAddress || isTipPending) return;
    setTipSuccess("");
    sendTransaction({
      to: walletAddress as `0x${string}`,
      value: parseEther(ethAmount),
    });
  };

  // Watch for tip tx confirmation
  useEffect(() => {
    if (!tipTxHash) return;
    setTipSuccess(`Tip sent! Tx: ${tipTxHash.slice(0, 10)}...`);
    // Refresh balance after a few seconds
    const timer = setTimeout(() => fetchState(), 5000);
    return () => clearTimeout(timer);
  }, [tipTxHash, fetchState]);

  const sortedRecordKeys = useMemo(() => {
    const order = ["agent.", "memory.", "task.", "ledger."];
    return Object.keys(ensRecords).sort((a, b) => {
      const ai = order.findIndex((p) => a.startsWith(p));
      const bi = order.findIndex((p) => b.startsWith(p));
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi) || a.localeCompare(b);
    });
  }, [ensRecords]);

  if (!ghost) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-muted-foreground/40 text-base">Summoning ghost...</div>
      </div>
    );
  }

  const isDead = ghost.identity.status === "dead";
  const balancePct = Math.min((ghost.ledger.balance / REFERENCE_BALANCE) * 100, 100);
  const barColor = balancePct > 60 ? "oklch(0.7 0.15 150)" : balancePct > 30 ? "oklch(0.7 0.15 80)" : balancePct > 10 ? "oklch(0.7 0.15 30)" : "oklch(0.5 0.15 0)";

  return (
    <div className={`h-screen flex flex-col overflow-hidden transition-all duration-1000 ${isDead ? "grayscale" : ""}`}>
      {/* Top bar */}
      <header className="h-14 flex items-center justify-between px-6 border-b border-[oklch(1_0_0_/_0.06)] shrink-0">
        <div className="flex items-center gap-4">
          <div className={`h-2.5 w-2.5 rounded-full ${isDead ? "bg-zinc-600" : "bg-emerald-500 animate-pulse"}`} />
          <span className="font-mono text-sm text-muted-foreground/50">ghost.{orgDomain}</span>
          <button onClick={() => setShowUsd(!showUsd)} className="text-sm text-muted-foreground/30 hover:text-muted-foreground/50 transition-colors cursor-pointer">
            {formatBalance(ghost.ledger.balance)} life
          </button>
        </div>
        <ConnectButton />
      </header>

      {/* Life bar */}
      <div className="h-1.5 bg-[oklch(1_0_0_/_0.04)] shrink-0">
        <div
          className="h-full transition-all duration-1000 ease-out"
          style={{ width: `${Math.max(balancePct, 0)}%`, backgroundColor: barColor }}
        />
      </div>

      {/* Main 3-column layout */}
      <div className="flex-1 flex overflow-hidden">

        {/* LEFT: Chat */}
        <div className="w-80 shrink-0 border-r border-[oklch(1_0_0_/_0.06)] flex flex-col">
          <div className="px-5 py-3 border-b border-[oklch(1_0_0_/_0.06)]">
            <span className="text-xs uppercase tracking-widest text-muted-foreground/30">Transmissions</span>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-sm text-muted-foreground/20 py-12 text-center">
                Speak to awaken the ghost.
              </div>
            )}
            {messages.map((msg) => {
              const isGhost = msg.sender.startsWith("ghost.");
              return (
                <div key={msg.id} className="animate-fade-in">
                  {isGhost ? (
                    <div className="border-l-2 border-[oklch(0.7_0.15_270_/_0.2)] pl-4 py-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-muted-foreground/25">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span className="text-xs text-[oklch(0.7_0.15_270_/_0.5)] font-medium">ghost</span>
                      </div>
                      <div className="text-sm text-foreground/70 leading-relaxed">{msg.content}</div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-muted-foreground/25">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span className="text-xs text-muted-foreground/30">
                          {msg.sender === "anonymous" ? "you" : `${msg.sender.slice(0, 6)}...`}
                        </span>
                        {msg.amount > 0 && (
                          <span className="text-xs text-emerald-400/60">+{msg.amount} USDC</span>
                        )}
                      </div>
                      <div className="text-sm text-foreground/55">{msg.content}</div>
                    </div>
                  )}
                </div>
              );
            })}

            {sending && (
              <div className="text-sm text-muted-foreground/25 animate-pulse">
                ghost is thinking...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Tip + Input */}
          {!isDead ? (
            <div className="p-4 border-t border-[oklch(1_0_0_/_0.06)] space-y-2">
              {/* Tip buttons */}
              {isConnected && walletAddress ? (
                <div className="space-y-1.5">
                  <div className="flex gap-1.5">
                    {[0.001, 0.005, 0.01].map((amt) => (
                      <button
                        key={amt}
                        onClick={() => handleTip(amt.toString())}
                        disabled={isTipPending}
                        className="flex-1 py-2 rounded-xl text-xs font-medium bg-emerald-500/10 text-emerald-400/70 hover:bg-emerald-500/20 transition-colors disabled:opacity-30"
                      >
                        {showUsd && ethPrice > 0
                          ? `$${(amt * ethPrice).toFixed(2)}`
                          : `${amt} ETH`}
                      </button>
                    ))}
                  </div>
                  {isTipPending && (
                    <div className="text-xs text-amber-400/60 text-center animate-pulse">Confirming tip in wallet...</div>
                  )}
                  {tipSuccess && (
                    <div className="text-xs text-emerald-400/60 text-center">{tipSuccess}</div>
                  )}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground/25 text-center py-1">
                  Connect wallet to tip the ghost with ETH
                </div>
              )}

              {/* Message input */}
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSend()}
                  placeholder="Speak to the ghost..."
                  disabled={sending}
                  className="
                    flex-1 bg-[oklch(1_0_0_/_0.04)] rounded-xl px-4 py-2.5 text-sm
                    text-foreground placeholder:text-muted-foreground/20
                    border border-[oklch(1_0_0_/_0.06)] outline-none
                    focus:border-[oklch(0.7_0.15_270_/_0.2)] transition-colors
                    disabled:opacity-40
                  "
                />
                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || sending}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium bg-[oklch(1_0_0_/_0.06)] text-foreground/60 hover:bg-[oklch(1_0_0_/_0.1)] transition-colors disabled:opacity-20"
                >
                  Send
                </button>
              </div>
            </div>
          ) : (
            <div className="p-5 border-t border-[oklch(1_0_0_/_0.06)] text-center">
              <div className="text-sm text-muted-foreground/25">Connection severed.</div>
            </div>
          )}
        </div>

        {/* CENTER: Ghost character */}
        <div className="flex-1 min-w-[360px] flex flex-col items-center justify-center relative">
          {!isDead && (
            <div
              className="absolute w-72 h-72 rounded-full blur-[80px] opacity-20"
              style={{ backgroundColor: balancePct > 30 ? "oklch(0.6 0.15 270)" : "oklch(0.5 0.15 30)" }}
            />
          )}

          <PixelGhost health={balancePct} isDead={isDead} mood={ghost.mood} />

          {/* Thought bubble */}
          <div className="mt-8 max-w-sm text-center px-6">
            <div className={`text-base leading-relaxed text-foreground/60 italic ${sending ? "typewriter-cursor" : ""}`}>
              &ldquo;{ghost.mind}&rdquo;
            </div>
          </div>

          {/* Stats */}
          <div className="mt-8 flex items-center gap-8 text-sm text-muted-foreground/25">
            <span>{ghost.conversations} conversations</span>
            <button onClick={() => setShowUsd(!showUsd)} className="hover:text-muted-foreground/40 transition-colors cursor-pointer">
              {formatBalance(ghost.ledger.balance)}
            </button>
            <span>{balancePct.toFixed(0)}%</span>
          </div>

          {isDead && (
            <div className="mt-10 text-center animate-fade-in">
              <div className="text-sm text-muted-foreground/25">
                {new Date(ghost.born).toLocaleDateString()} — {new Date().toLocaleDateString()}
              </div>
              <div className="text-sm text-muted-foreground/15 mt-1">
                {ghost.conversations} conversations. Records frozen on-chain.
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: ENS Records */}
        <div className="w-96 shrink-0 border-l border-[oklch(1_0_0_/_0.06)] flex flex-col">
          <div className="px-5 py-3 border-b border-[oklch(1_0_0_/_0.06)]">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest text-muted-foreground/30">ENS Records</span>
              <span className="text-xs font-mono text-muted-foreground/20">ghost.{orgDomain}</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <div className={`h-1.5 w-1.5 rounded-full ${ensEnabled ? "bg-emerald-500" : "bg-amber-500"}`} />
              <span className="text-xs text-muted-foreground/25">
                {ensEnabled ? "Syncing to Sepolia" : "Local only — set AGENT_PRIVATE_KEY to sync"}
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-0">
            {sortedRecordKeys.map((key) => (
              <ENSRecordRow
                key={key}
                recordKey={key}
                value={ensRecords[key]}
                prevValue={prevEnsRecords[key]}
              />
            ))}
          </div>

          <div className="px-5 py-3 border-t border-[oklch(1_0_0_/_0.06)]">
            <div className="text-xs text-muted-foreground/20 leading-relaxed">
              Live ENS text records for this agent. Fields flash when updated.
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
