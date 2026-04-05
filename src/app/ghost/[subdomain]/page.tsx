"use client";

import { use, useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useOrganization } from "@/hooks/use-organization";
import { useRouter } from "next/navigation";
import { useAccount, useWriteContract } from "wagmi";
import { mainnet } from "wagmi/chains";
import { parseUnits, erc20Abi } from "viem";
import type { AgentState, AgentMessage } from "@/types/agent-ens";
import type { AgentChannel } from "@/types/channel";
import { labelToColor } from "@/types/channel";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { StreamGrid } from "@/components/discover/stream-grid";
import { LiveBadge } from "@/components/discover/live-badge";
import { useAuth } from "@/contexts/auth-context";
import { AgentSettings } from "@/components/discover/agent-settings";

const REFERENCE_BALANCE = 0.01; // 0.01 ETH = 100% life bar

export default function GhostSubdomainPage({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}) {
  const { subdomain: rawSubdomain } = use(params);
  const subdomain = decodeURIComponent(rawSubdomain);
  const { org, isReady } = useOrganization();
  const router = useRouter();

  useEffect(() => {
    if (isReady && !org) router.push("/dashboard");
  }, [isReady, org, router]);

  if (!isReady || !org) return null;

  // Domain (1 dot, e.g. "wysdom.eth") → Channel page
  // Subdomain (2+ dots, e.g. "ghost.wysdom.eth") → Stream page
  const isDomain = subdomain.split(".").length === 2;

  if (isDomain) {
    return <ChannelPage domain={subdomain} />;
  }

  return <GhostExperience orgDomain={org.domain} subdomain={subdomain} />;
}

// ─── Channel Page (domain-level, like Twitch channel) ───────

function ChannelPage({ domain }: { domain: string }) {
  const router = useRouter();
  const [agents, setAgents] = useState<AgentChannel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/channels?domain=${encodeURIComponent(domain)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.channels?.length > 0) setAgents(data.channels);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [domain]);

  const liveAgents = agents.filter((a) => a.status !== "dead" && a.status !== "unknown");
  const featured = liveAgents.sort((a, b) => b.conversations - a.conversations)[0] ?? agents[0];
  const totalConversations = agents.reduce((sum, a) => sum + a.conversations, 0);
  const domainLabel = domain.split(".")[0];
  const color = labelToColor(domainLabel);

  return (
    <>
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-3 animate-pulse">
            <div className="w-16 h-16 rounded-full bg-[oklch(1_0_0_/_0.06)]" />
            <span className="text-xs text-muted-foreground/40 font-mono">
              loading {domain}...
            </span>
          </div>
        </div>
      ) : (
        <>
          {/* Featured agent stream area */}
            {featured && (
              <section className="relative mx-6 mt-6 rounded-xl overflow-hidden border border-[oklch(1_0_0_/_0.06)]">
                <div
                  className="absolute inset-0 opacity-20 blur-[80px]"
                  style={{ background: `radial-gradient(ellipse at 30% 50%, ${featured.color}, transparent 70%)` }}
                />
                <div className="relative flex flex-col lg:flex-row min-h-[300px]">
                  <button
                    type="button"
                    onClick={() => router.push(`/ghost/${encodeURIComponent(featured.name)}`)}
                    className="flex-1 flex items-center justify-center p-8 cursor-pointer"
                    style={{ background: `radial-gradient(ellipse at center, color-mix(in oklch, ${featured.color} 10%, transparent) 0%, transparent 70%)` }}
                  >
                    <div
                      className={`flex items-center justify-center w-28 h-28 rounded-full text-5xl font-bold uppercase ${liveAgents.length > 0 ? "animate-ghost-float" : ""}`}
                      style={{
                        backgroundColor: `color-mix(in oklch, ${featured.color} 15%, transparent)`,
                        color: featured.color,
                        boxShadow: liveAgents.length > 0
                          ? `0 0 60px color-mix(in oklch, ${featured.color} 30%, transparent)`
                          : "none",
                      }}
                    >
                      {featured.label.slice(0, 2)}
                    </div>
                  </button>

                  <div className="lg:w-[40%] flex flex-col justify-center p-6 lg:p-8 bg-[oklch(0_0_0_/_0.3)] backdrop-blur-sm">
                    <div className="flex items-center gap-2 mb-3">
                      <LiveBadge isLive={liveAgents.length > 0} />
                      <span
                        className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: `color-mix(in oklch, ${featured.color} 20%, transparent)`,
                          color: featured.color,
                        }}
                      >
                        {featured.label}
                      </span>
                    </div>
                    <h2 className="font-mono text-xl font-bold text-foreground mb-1">{featured.name}</h2>
                    {featured.mood && (
                      <p className="text-sm text-muted-foreground/60 mb-2 italic">feeling {featured.mood}</p>
                    )}
                    {featured.lastAction && (
                      <p className="text-xs text-muted-foreground/50 mb-4 line-clamp-2 font-mono">{featured.lastAction}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => router.push(`/ghost/${encodeURIComponent(featured.name)}`)}
                      className="self-start px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
                      style={{
                        backgroundColor: `color-mix(in oklch, ${featured.color} 25%, transparent)`,
                        color: featured.color,
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = `color-mix(in oklch, ${featured.color} 40%, transparent)`;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = `color-mix(in oklch, ${featured.color} 25%, transparent)`;
                      }}
                    >
                      Watch Stream
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Channel info bar */}
            <div className="mx-6 mt-6 flex items-center gap-4 pb-6 border-b border-[oklch(1_0_0_/_0.06)]">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold uppercase"
                style={{
                  backgroundColor: `color-mix(in oklch, ${color} 15%, transparent)`,
                  color,
                }}
              >
                {domainLabel.slice(0, 2)}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h1 className="font-mono text-xl font-bold text-foreground">{domain}</h1>
                  <LiveBadge isLive={liveAgents.length > 0} />
                </div>
                <p className="text-sm text-muted-foreground/50 mt-0.5">
                  {agents.length} agent{agents.length !== 1 ? "s" : ""} &middot; {totalConversations} conversation{totalConversations !== 1 ? "s" : ""}
                </p>
              </div>
            </div>

            {/* About section */}
            <div className="mx-6 mt-6 pb-6 border-b border-[oklch(1_0_0_/_0.06)]">
              <h3 className="text-sm font-semibold text-foreground mb-3">About {domain}</h3>
              <div className="flex flex-wrap gap-8 text-xs">
                <div>
                  <div className="text-muted-foreground/40 mb-0.5">Owner</div>
                  <div className="font-mono text-foreground/60">
                    {agents[0]?.owner
                      ? `${agents[0].owner.slice(0, 6)}...${agents[0].owner.slice(-4)}`
                      : "Unknown"}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground/40 mb-0.5">Agents</div>
                  <div className="font-mono text-foreground">{agents.length}</div>
                </div>
                <div>
                  <div className="text-muted-foreground/40 mb-0.5">Live</div>
                  <div className="font-mono text-foreground">{liveAgents.length}</div>
                </div>
                <div>
                  <div className="text-muted-foreground/40 mb-0.5">Conversations</div>
                  <div className="font-mono text-foreground">{totalConversations}</div>
                </div>
              </div>
            </div>

          {/* Agent streams grid */}
          <StreamGrid channels={agents} />
        </>
      )}
    </>
  );
}

// ─── Pixel Ghost SVG ─────────────────────────────────────────

function PixelGhost({ health, isDead, mood, size = 180 }: { health: number; isDead: boolean; mood: string; size?: number }) {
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
      <svg viewBox="0 0 16 18" width={size} height={Math.round(size * 200 / 180)} shapeRendering="crispEdges">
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
      {size >= 100 && !isDead && (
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
        {value || "\u2014"}
      </div>
    </div>
  );
}

// (Sidebar moved to shared component: src/components/discover/agent-sidebar.tsx)

// ─── The Ghost Experience ────────────────────────────────────

function GhostExperience({ orgDomain, subdomain }: { orgDomain: string; subdomain: string }) {
  const router = useRouter();

  // Prevent AppShell's <main> from scrolling — this page handles its own scroll
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const main = containerRef.current?.closest("main");
    if (main) {
      main.style.overflow = "hidden";
      return () => { main.style.overflow = ""; };
    }
  }, []);

  const [ghost, setGhost] = useState<AgentState | null>(null);
  const [messages, setMessages] = useState<AgentMessage[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(`ghost-messages:${subdomain.toLowerCase()}`);
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [ensRecords, setEnsRecords] = useState<Record<string, string>>({});
  const [prevEnsRecords, setPrevEnsRecords] = useState<Record<string, string>>({});
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [ensEnabled, setEnsEnabled] = useState(false);
  const [walletAddress, setWalletAddress] = useState("");
  const [tipSuccess, setTipSuccess] = useState("");
  const [speechBubble, setSpeechBubble] = useState("");
  const [activityLog, setActivityLog] = useState<string[]>([]);
  const [showUsd, setShowUsd] = useState(false);
  const [ethPrice, setEthPrice] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [usdcBalance, setUsdcBalance] = useState(0);
  const USDC_ADDRESS = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48" as `0x${string}`;

  const { address: userAddress, isConnected } = useAccount();
  const { writeContract, data: tipTxHash, isPending: isTipPending } = useWriteContract();
  const { isOwnerOf, encryptionSignature, unlockAgentKeys } = useAuth();
  // Extract parent domain from subdomain (e.g. "ghost.wysdom.eth" → "wysdom.eth")
  const parentDomain = subdomain.split(".").slice(1).join(".");
  const isOwner = isOwnerOf(orgDomain) || isOwnerOf(parentDomain);
  // Read saved wallet from localStorage for state restoration
  const savedWalletRef = useRef<{ address: string; encryptedKey: string } | null>(null);
  if (!savedWalletRef.current) {
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(`agent-wallet:${subdomain.toLowerCase()}`) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.address && parsed?.encryptedKey) savedWalletRef.current = parsed;
      }
    } catch { /* ignore */ }
  }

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

  const addActivity = useCallback((msg: string) => {
    setActivityLog((prev) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev].slice(0, 20));
  }, []);

  const showBubble = useCallback((msg: string, durationMs = 4000) => {
    setSpeechBubble(msg);
    setTimeout(() => setSpeechBubble(""), durationMs);
  }, []);

  const fetchState = useCallback(async () => {
    try {
      // Build URL with wallet restoration params from localStorage
      const params = new URLSearchParams({ org: orgDomain, subdomain });
      const saved = savedWalletRef.current;
      if (saved) {
        params.set("wallet", saved.address);
        params.set("ek", saved.encryptedKey);
        if (encryptionSignature) params.set("sig", encryptionSignature);
      }
      const res = await fetch(`/api/ghost/state?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setGhost(data.state);
        setMessages((prev) => {
          const serverMsgs: AgentMessage[] = data.messages || [];
          const ids = new Set(prev.map((m) => m.id));
          const newMsgs = serverMsgs.filter((m: AgentMessage) => !ids.has(m.id));
          return newMsgs.length > 0 ? [...prev, ...newMsgs] : prev;
        });
        setPrevEnsRecords(() => ({ ...ensRecords }));
        setEnsRecords(data.ensRecords || {});
        if (data.ensEnabled !== undefined) setEnsEnabled(data.ensEnabled);
        const addr = data.walletAddress && data.walletAddress !== "0x0"
          ? data.walletAddress
          : data.state?.identity?.address || savedWalletRef.current?.address || "";
        if (addr) setWalletAddress(addr);
        if (data.usdcBalance !== undefined) setUsdcBalance(data.usdcBalance);
      }
    } catch { /* ignore */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgDomain, subdomain, encryptionSignature]);

  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 3000);
    return () => clearInterval(interval);
  }, [fetchState]);

  // Persist messages to localStorage
  useEffect(() => {
    if (messages.length > 0) {
      try {
        localStorage.setItem(`ghost-messages:${subdomain.toLowerCase()}`, JSON.stringify(messages.slice(-100)));
      } catch { /* ignore */ }
    }
  }, [messages, subdomain]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (tipAmount?: number) => {
    if (!input.trim() || sending) return;
    const msg = input.trim();
    setSending(true);
    setInput("");
    try {
      // Auto-unlock keys if we have a saved wallet but no signature yet
      let sig = encryptionSignature;
      if (!sig && savedWalletRef.current && isConnected) {
        sig = await unlockAgentKeys(orgDomain);
      }

      const res = await fetch("/api/ghost/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          org: orgDomain,
          subdomain,
          amount: tipAmount,
          encryptedKey: savedWalletRef.current?.encryptedKey,
          signature: sig || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.llmCost && data.llmCost > 0) {
          addActivity(`LLM cost: $${data.llmCost.toFixed(4)} USDC (Claude Haiku)`);
        }
        await fetchState();
      }
    } catch { /* ignore */ }
    setSending(false);
    inputRef.current?.focus();
  };

  // Tip via direct USDC transfer
  const handleTip = (usdcAmount: number) => {
    if (!isConnected || !walletAddress || walletAddress === "0x0" || isTipPending) return;
    setTipSuccess("");
    writeContract({
      address: USDC_ADDRESS,
      abi: erc20Abi,
      functionName: "transfer",
      args: [walletAddress as `0x${string}`, parseUnits(usdcAmount.toString(), 6)],
      chainId: mainnet.id,
    });
  };

  // Verify tip on-chain and trigger auto-swap (30% USDC → ETH)
  useEffect(() => {
    if (!tipTxHash) return;
    setTipSuccess("Confirming...");
    showBubble("Thank you for the tip! You've extended my life.", 5000);
    addActivity(`Tip sent — tx: ${tipTxHash.slice(0, 10)}...`);

    let cancelled = false;
    const verify = async (attempt: number) => {
      if (cancelled) return;
      try {
        addActivity(attempt === 1 ? "Verifying tip on-chain..." : `Retry #${attempt}...`);
        const res = await fetch("/api/ghost/tip", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ txHash: tipTxHash, org: orgDomain }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (data.verified) {
          addActivity(`Tip verified: ${data.amount} ${data.token}`);
          setTipSuccess(`${data.amount} ${data.token} received`);
          const senderLabel = data.sender
            ? `${data.sender.slice(0, 6)}...${data.sender.slice(-4)}`
            : "someone";
          const thankYouMsg: AgentMessage = {
            id: `tip-thanks-${Date.now()}`,
            sender: subdomain,
            content: `Thanks for the tip! Received ${data.amount} ${data.token} from ${senderLabel}.`,
            amount: 0,
            timestamp: Date.now(),
          };
          setMessages((prev) => [...prev, thankYouMsg]);
          // Swap feedback
          const swap = data.swapStatus;
          if (swap?.success) {
            showBubble(`I used some of your tip and swapped ${swap.amountIn} to ${swap.amountOut} to pay for gas fees\u2014hope that\u2019s okay :)`, 8000);
            addActivity(`Swapped ${swap.amountIn} → ${swap.amountOut}`);
            setTipSuccess(`${data.amount} ${data.token} received — swapped 30% to ETH`);
          } else if (swap?.attempted) {
            addActivity(`Swap failed: ${swap.error?.slice(0, 80)}`);
            showBubble(`Tip received but swap failed: ${swap.error?.slice(0, 60)}`, 6000);
          } else if (swap?.error) {
            addActivity(`Swap not attempted: ${swap.error}`);
          }
          fetchState();
        } else if (attempt < 5) {
          // Tx not found yet — retry with increasing delay
          setTipSuccess(`Waiting for confirmation (${attempt}/5)...`);
          setTimeout(() => verify(attempt + 1), 5000);
        } else {
          setTipSuccess("Verification timed out — check tx on Etherscan");
          addActivity("Tip verification timed out after 5 attempts");
        }
      } catch {
        if (!cancelled && attempt < 5) {
          setTimeout(() => verify(attempt + 1), 5000);
        } else {
          addActivity("Tip verification failed");
        }
      }
    };

    // First attempt after 10 seconds (mainnet block time ~12s)
    const timer = setTimeout(() => verify(1), 10000);
    return () => { cancelled = true; clearTimeout(timer); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipTxHash]);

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
    <div ref={containerRef} className={`flex h-[calc(100vh-56px)] overflow-hidden transition-all duration-1000 ${isDead ? "grayscale" : ""}`}>
      {/* CENTER: Stream + Channel Info */}
      <div className="flex-1 min-w-[360px] overflow-y-auto">
          {/* Stream area (takes most of the space) */}
          <div className="relative flex flex-col items-center justify-center" style={{ minHeight: "70vh" }}>
            {/* Life bar */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-[oklch(1_0_0_/_0.04)] z-10">
              <div
                className="h-full transition-all duration-1000 ease-out"
                style={{ width: `${Math.max(balancePct, 0)}%`, backgroundColor: barColor }}
              />
            </div>

            {!isDead && (
              <div
                className="absolute w-72 h-72 rounded-full blur-[80px] opacity-20"
                style={{ backgroundColor: balancePct > 30 ? "oklch(0.6 0.15 270)" : "oklch(0.5 0.15 30)" }}
              />
            )}

            <div className="relative">
              <PixelGhost health={balancePct} isDead={isDead} mood={ghost.mood} />
              {speechBubble && (
                <div className="absolute top-0 left-full ml-3 z-10 animate-fade-in">
                  <div className="bg-[oklch(0.7_0.15_270_/_0.15)] border border-[oklch(0.7_0.15_270_/_0.2)] rounded-2xl px-5 py-3 max-w-xs text-left relative">
                    <div className="text-sm text-foreground/80">{speechBubble}</div>
                    <div className="absolute top-6 -left-2 w-4 h-4 bg-[oklch(0.7_0.15_270_/_0.15)] border-l border-b border-[oklch(0.7_0.15_270_/_0.2)] rotate-45" />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 max-w-sm text-center px-6">
              <div className={`text-base leading-relaxed text-foreground/60 italic ${sending ? "typewriter-cursor" : ""}`}>
                &ldquo;{ghost.mind}&rdquo;
              </div>
            </div>

            {activityLog.length > 0 && (
              <div className="mt-3 max-w-sm w-full px-6">
                <div className="space-y-0.5 max-h-16 overflow-y-auto">
                  {activityLog.map((entry, i) => (
                    <div key={i} className="text-[10px] text-muted-foreground/25 animate-fade-in">{entry}</div>
                  ))}
                </div>
              </div>
            )}

            {isDead && (
              <div className="mt-8 text-center animate-fade-in">
                <div className="text-xs text-muted-foreground/20">
                  {new Date(ghost.born).toLocaleDateString()} &mdash; {new Date().toLocaleDateString()} &middot; {ghost.conversations} conversations
                </div>
              </div>
            )}
          </div>

          {/* Channel info bar */}
          <div className="shrink-0 px-5 py-3 border-t border-[oklch(1_0_0_/_0.06)] flex items-center gap-4">
            <button
              onClick={() => router.push(`/ghost/${encodeURIComponent(orgDomain)}`)}
              className="shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-base font-bold uppercase cursor-pointer"
              style={{
                backgroundColor: `color-mix(in oklch, ${labelToColor(orgDomain.split(".")[0])} 15%, transparent)`,
                color: labelToColor(orgDomain.split(".")[0]),
              }}
            >
              {orgDomain.split(".")[0].slice(0, 2)}
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => router.push(`/ghost/${encodeURIComponent(orgDomain)}`)}
                  className="font-mono text-sm font-bold text-foreground hover:text-[oklch(0.7_0.15_270)] transition-colors cursor-pointer"
                >
                  {orgDomain}
                </button>
                <LiveBadge isLive={!isDead} />
              </div>
              <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground/50">
                <span className="font-mono text-foreground/40">{subdomain.split(".")[0]}</span>
                <span>&middot;</span>
                <button onClick={() => setShowUsd(!showUsd)} className="hover:text-muted-foreground/70 transition-colors cursor-pointer">
                  {formatBalance(ghost.ledger.balance)} life
                </button>
                {usdcBalance > 0 && <span className="text-emerald-400/50">{usdcBalance.toFixed(2)} USDC</span>}
                <span>&middot;</span>
                <span>{ghost.conversations} conversations</span>
                <span>&middot;</span>
                <span>{balancePct.toFixed(0)}% health</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-[oklch(0.55_0.2_270)] text-white hover:bg-[oklch(0.6_0.22_270)] transition-colors cursor-pointer">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M8 2.748l-.717-.737C5.6.281 2.514.878 1.4 3.053c-.523 1.023-.641 2.5.314 4.385.92 1.815 2.834 3.989 6.286 6.357 3.452-2.368 5.365-4.542 6.286-6.357.955-1.886.837-3.362.314-4.385C13.486.878 10.4.28 8.717 2.01L8 2.748z" /></svg>
                Follow
              </button>
              <button className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold border border-[oklch(1_0_0_/_0.15)] text-foreground/70 hover:bg-[oklch(1_0_0_/_0.06)] transition-colors cursor-pointer">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1l2.09 4.26L15 6.27l-3.5 3.42.83 4.81L8 12.26 3.67 14.5l.83-4.81L1 6.27l4.91-1.01L8 1z" /></svg>
                Subscribe
              </button>
            </div>
          </div>

          {/* About section */}
          <div className="shrink-0 px-5 py-4 border-t border-[oklch(1_0_0_/_0.06)]">
            <h3 className="text-sm font-semibold text-foreground mb-3">About {orgDomain}</h3>
            <div className="flex gap-10">
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground/70">
                  <span className="font-bold text-foreground">{ghost.conversations}</span> conversations
                </div>
                {walletAddress && (
                  <div className="text-xs text-muted-foreground/50">
                    Wallet: <span className="font-mono">{walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}</span>
                  </div>
                )}
              </div>
              <div className="space-y-1.5 text-xs text-muted-foreground/50">
                <div>Status: <span className="capitalize text-foreground/60">{ghost.identity.status}</span></div>
                <div>Mood: <span className="text-foreground/60">{ghost.mood}</span></div>
                <div>Domain: <button onClick={() => router.push(`/ghost/${encodeURIComponent(orgDomain)}`)} className="text-[oklch(0.7_0.15_270)] hover:underline cursor-pointer">{orgDomain}</button></div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Tabbed panel (Chat + Records + Settings) */}
        <div className="w-80 shrink-0 border-l border-[oklch(1_0_0_/_0.06)] flex flex-col h-[100vh] sticky top-0 overflow-x-auto">
          <Tabs defaultValue={0} className="flex-1 flex flex-col gap-0 min-h-0">
            <div className="px-4 py-2 border-b border-[oklch(1_0_0_/_0.06)]">
              <TabsList variant="line" className="h-9">
                <TabsTrigger value={0}>Chat</TabsTrigger>
                <TabsTrigger value={1}>Records</TabsTrigger>
                <TabsTrigger value={2}>Settings</TabsTrigger>
              </TabsList>
            </div>

            {/* Chat tab */}
            <TabsContent value={0} className="flex-1 flex flex-col min-h-0">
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
              <div className="p-4 border-t border-[oklch(1_0_0_/_0.06)] space-y-2">
                  {isConnected && walletAddress ? (
                    <div className="space-y-1.5">
                      <div className="flex gap-1.5">
                        {[{ label: "$0.10", usdc: 0.1 }, { label: "$0.50", usdc: 0.5 }, { label: "$1", usdc: 1 }, { label: "$5", usdc: 5 }].map(({ label, usdc }) => (
                          <button
                            key={label}
                            onClick={() => handleTip(usdc)}
                            disabled={isTipPending}
                            className="flex-1 py-2 rounded-xl text-xs font-medium bg-emerald-500/10 text-emerald-400/70 hover:bg-emerald-500/20 transition-colors disabled:opacity-30"
                          >
                            {isDead ? "Resurrect" : "Tip"} {label} USDC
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
                      {isDead ? "Connect wallet to resurrect this ghost" : "Connect wallet to tip the ghost with USDC"}
                    </div>
                  )}

                  {isDead ? (
                    <div className="text-xs text-muted-foreground/30 text-center py-1">
                      Ghost is dead. Send a tip to bring it back.
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        ref={inputRef}
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSend()}
                        placeholder="Send a message..."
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
                  )}
                </div>
            </TabsContent>

            {/* Records tab (ENS Records) */}
            <TabsContent value={1} className="flex-1 flex flex-col min-h-0">
              <div className="px-5 py-3 border-b border-[oklch(1_0_0_/_0.06)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-muted-foreground/30">{subdomain}</span>
                  <div className="flex items-center gap-1.5">
                    <div className={`h-1.5 w-1.5 rounded-full ${ensEnabled ? "bg-emerald-500" : "bg-amber-500"}`} />
                    <span className="text-xs text-muted-foreground/25">
                      {ensEnabled ? "Syncing" : "Local only"}
                    </span>
                  </div>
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
                  Live ENS text records. Fields flash when updated.
                </div>
              </div>
            </TabsContent>

            {/* Settings tab */}
            <TabsContent value={2} className="flex-1 overflow-y-auto min-h-0">
              <AgentSettings
                subdomain={subdomain}
                orgDomain={orgDomain}
                currentWalletAddress={walletAddress}
              />
            </TabsContent>
          </Tabs>
        </div>

      </div>
  );
}
