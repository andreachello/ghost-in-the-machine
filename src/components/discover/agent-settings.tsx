"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useSendTransaction, useWriteContract, useReadContract } from "wagmi";
import { parseEther, namehash } from "viem";
import { resolverAbi, PUBLIC_RESOLVER } from "@/lib/ens/constants";
import { Wallet, Key, Check, Loader2, AlertCircle, Copy, ExternalLink, Zap, Shield } from "lucide-react";

interface AgentSettingsProps {
  subdomain: string;
  orgDomain: string;
  currentWalletAddress: string;
}

// localStorage keys
function lsKey(subdomain: string) {
  return `agent-wallet:${subdomain.toLowerCase()}`;
}

function saveWalletToStorage(subdomain: string, address: string, encryptedKey: string) {
  try {
    localStorage.setItem(lsKey(subdomain), JSON.stringify({ address, encryptedKey }));
  } catch { /* storage full or unavailable */ }
}

function loadWalletFromStorage(subdomain: string): { address: string; encryptedKey: string } | null {
  try {
    const raw = localStorage.getItem(lsKey(subdomain));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.address && parsed?.encryptedKey) return parsed;
    return null;
  } catch { return null; }
}

export function AgentSettings({ subdomain, orgDomain, currentWalletAddress }: AgentSettingsProps) {
  const { unlockAgentKeys, encryptionSignature, isConnected, address: ownerAddress } = useAuth();
  const [agentWallet, setAgentWallet] = useState<string | null>(
    currentWalletAddress && currentWalletAddress !== "0x0" ? currentWalletAddress : null
  );
  const [encryptedKey, setEncryptedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [step, setStep] = useState<"idle" | "signing" | "generating" | "done">("idle");
  const [fundingStatus, setFundingStatus] = useState<"unfunded" | "funded">("unfunded");
  const [ethBalance, setEthBalance] = useState<string>("0");
  const [ensCommitted, setEnsCommitted] = useState(false);
  const [ensCommitting, setEnsCommitting] = useState(false);
  const [fundingTx, setFundingTx] = useState(false);
  const [approvalPending, setApprovalPending] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { sendTransactionAsync } = useSendTransaction();
  const { writeContractAsync } = useWriteContract();

  // Check if agent wallet is approved as ENS operator for this subdomain
  const subdomainNode = namehash(subdomain);
  const { data: isApproved, refetch: refetchApproval } = useReadContract({
    address: PUBLIC_RESOLVER as `0x${string}`,
    abi: resolverAbi,
    functionName: "isApprovedFor",
    args: ownerAddress && agentWallet
      ? [ownerAddress, subdomainNode, agentWallet as `0x${string}`]
      : undefined,
    query: { enabled: !!ownerAddress && !!agentWallet },
  });

  const handleApproveAgent = async () => {
    if (!agentWallet || approvalPending) return;
    setApprovalPending(true);
    setError(null);
    try {
      await writeContractAsync({
        address: PUBLIC_RESOLVER as `0x${string}`,
        abi: resolverAbi,
        functionName: "approve",
        args: [subdomainNode, agentWallet as `0x${string}`, true],
      });
      // Wait a moment then refetch approval status
      setTimeout(() => refetchApproval(), 3000);
    } catch (err) {
      if (err instanceof Error && !err.message.includes("rejected")) {
        setError(err.message.slice(0, 100));
      }
    }
    setApprovalPending(false);
  };

  // Restore wallet from localStorage on mount
  useEffect(() => {
    const saved = loadWalletFromStorage(subdomain);
    if (saved && !agentWallet) {
      setAgentWallet(saved.address);
      setEncryptedKey(saved.encryptedKey);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subdomain]);

  // Update wallet from props
  useEffect(() => {
    if (currentWalletAddress && currentWalletAddress !== "0x0") {
      setAgentWallet(currentWalletAddress);
    }
  }, [currentWalletAddress]);

  // Poll ETH balance when wallet exists
  const checkBalance = useCallback(async (address: string) => {
    try {
      const res = await fetch(`/api/ghost/tip?org=${encodeURIComponent(orgDomain)}`);
      if (!res.ok) return;
      const data = await res.json();
      const eth = data.balances?.eth ?? 0;
      setEthBalance(String(eth));
      setFundingStatus(eth > 0 ? "funded" : "unfunded");
    } catch { /* ignore */ }
  }, [orgDomain]);

  useEffect(() => {
    if (!agentWallet || agentWallet === "0x0") return;
    // Initial check
    checkBalance(agentWallet);
    // Poll every 10s until funded
    if (fundingStatus !== "funded") {
      pollRef.current = setInterval(() => checkBalance(agentWallet), 10_000);
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [agentWallet, fundingStatus, checkBalance]);

  // Stop polling once funded
  useEffect(() => {
    if (fundingStatus === "funded" && pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, [fundingStatus]);

  // Commit to ENS — unlocks keys first if needed, then syncs
  const handleCommitENS = async () => {
    if (ensCommitted || ensCommitting) return;
    setEnsCommitting(true);
    try {
      // Ensure we have a signature — prompt user to sign if needed
      let sig = encryptionSignature;
      if (!sig) {
        sig = await unlockAgentKeys(orgDomain);
        if (!sig) {
          setEnsCommitting(false);
          return;
        }
      }

      const ek = encryptedKey || loadWalletFromStorage(subdomain)?.encryptedKey;
      const res = await fetch("/api/agents/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "commit-ens",
          subdomain,
          encryptedKey: ek,
          signature: sig,
        }),
      });
      if (res.ok) {
        setEnsCommitted(true);
      }
    } catch { /* ignore */ }
    setEnsCommitting(false);
  };

  const handleFund = async (ethAmount: string) => {
    if (!agentWallet || fundingTx) return;
    setFundingTx(true);
    setError(null);
    try {
      await sendTransactionAsync({
        to: agentWallet as `0x${string}`,
        value: parseEther(ethAmount),
      });
      // After tx submitted, poll will pick up the new balance
    } catch (err) {
      if (err instanceof Error && !err.message.includes("rejected")) {
        setError(err.message);
      }
    }
    setFundingTx(false);
  };

  const handleGenerateWallet = async () => {
    setError(null);
    setStep("signing");

    try {
      let signature = encryptionSignature;
      if (!signature) {
        signature = await unlockAgentKeys(orgDomain);
        if (!signature) {
          setError("Wallet signature required to generate agent keys.");
          setStep("idle");
          return;
        }
      }

      setStep("generating");

      // Generate wallet on server — it saves to agent state + ens-sync handles ENS writes
      const res = await fetch("/api/agents/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          subdomain,
          signature,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to generate wallet");
      }

      const data = await res.json();
      setAgentWallet(data.address);
      setEncryptedKey(data.encryptedKey);
      // Persist to localStorage so wallet survives reloads
      saveWalletToStorage(subdomain, data.address, data.encryptedKey);
      setFundingStatus("unfunded");
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate wallet");
      setStep("idle");
    }
  };

  const copyAddress = () => {
    if (agentWallet) {
      navigator.clipboard.writeText(agentWallet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const hasWallet = !!agentWallet;
  const isProcessing = step === "signing" || step === "generating";

  return (
    <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
      {/* Header */}
      <div>
        <h3 className="text-base font-semibold text-foreground/90">Agent Settings</h3>
        <p className="text-sm text-muted-foreground/40 font-mono mt-1">{subdomain}</p>
      </div>

      {/* Wallet Section */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Wallet size={14} className="text-muted-foreground/50" />
          <span className="text-sm font-semibold text-foreground/70">Agent Wallet</span>
        </div>

        {hasWallet ? (
          <div className="space-y-2">
            <div className="p-3 rounded-lg bg-[oklch(1_0_0_/_0.04)] border border-[oklch(1_0_0_/_0.08)]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-muted-foreground/40">Address</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={copyAddress}
                    className="p-1 rounded hover:bg-[oklch(1_0_0_/_0.08)] text-muted-foreground/40 hover:text-foreground/60 cursor-pointer"
                  >
                    {copied ? <Check size={10} /> : <Copy size={10} />}
                  </button>
                  <a
                    href={`https://etherscan.io/address/${agentWallet}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1 rounded hover:bg-[oklch(1_0_0_/_0.08)] text-muted-foreground/40 hover:text-foreground/60"
                  >
                    <ExternalLink size={10} />
                  </a>
                </div>
              </div>
              <p className="text-[11px] font-mono text-foreground/70 break-all">
                {agentWallet}
              </p>
            </div>

            {/* Fund wallet */}
            <div className="p-3 rounded-lg border border-dashed border-amber-500/20 bg-amber-500/5 space-y-2">
              <div className="flex items-center gap-2">
                <Zap size={12} className="text-amber-400" />
                <span className="text-sm font-medium text-amber-400">Fund with ETH</span>
              </div>
              <p className="text-xs text-muted-foreground/40 leading-relaxed">
                Send ETH to give the agent gas for ENS writes and swaps.
              </p>
              {isConnected ? (
                <div className="flex gap-1.5">
                  {[
                    { label: "0.0001 ETH", value: "0.0001" },
                    { label: "0.001 ETH", value: "0.001" },
                    { label: "0.005 ETH", value: "0.005" },
                  ].map(({ label, value }) => (
                    <button
                      key={value}
                      onClick={() => handleFund(value)}
                      disabled={fundingTx}
                      className="flex-1 py-1.5 rounded-lg text-xs font-medium bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors disabled:opacity-30 cursor-pointer"
                    >
                      {fundingTx ? <Loader2 size={10} className="animate-spin mx-auto" /> : label}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground/30">Connect wallet to fund</p>
              )}
              <div className="text-xs text-muted-foreground/25">
                Balance: {Number(ethBalance).toFixed(6)} ETH
              </div>
            </div>

            {ensCommitting && (
              <div className="flex items-center gap-1.5 text-sm text-amber-400">
                <Loader2 size={12} className="animate-spin" />
                <span>Committing to ENS...</span>
              </div>
            )}

            {ensCommitted && (
              <div className="flex items-center gap-1.5 text-sm text-green-400">
                <Check size={12} />
                <span>Wallet committed to ENS text records.</span>
              </div>
            )}

            {!ensCommitted && !ensCommitting && fundingStatus === "funded" && isConnected && (
              <button
                onClick={handleCommitENS}
                className="w-full py-2 rounded-lg text-xs font-medium bg-[oklch(0.55_0.2_270)] text-white hover:bg-[oklch(0.6_0.22_270)] transition-colors cursor-pointer"
              >
                Sign &amp; Commit to ENS
              </button>
            )}

            {/* ENS Operator Approval */}
            <div className="p-3 rounded-lg border border-[oklch(1_0_0_/_0.08)] bg-[oklch(1_0_0_/_0.02)] space-y-2">
              <div className="flex items-center gap-2">
                <Shield size={12} className="text-muted-foreground/50" />
                <span className="text-sm font-medium text-foreground/60">ENS Write Access</span>
              </div>
              {isApproved ? (
                <div className="flex items-center gap-1.5 text-sm text-green-400">
                  <Check size={12} />
                  <span>Agent approved to write ENS records</span>
                </div>
              ) : (
                <>
                  <p className="text-xs text-muted-foreground/40 leading-relaxed">
                    Approve this agent wallet to write text records on <span className="font-mono">{subdomain}</span>. One-time on-chain transaction from your wallet.
                  </p>
                  {isConnected ? (
                    <button
                      onClick={handleApproveAgent}
                      disabled={approvalPending}
                      className="w-full py-2 rounded-lg text-xs font-medium bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors disabled:opacity-30 cursor-pointer"
                    >
                      {approvalPending ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 size={10} className="animate-spin" />
                          Approving...
                        </span>
                      ) : (
                        "Approve Agent for ENS"
                      )}
                    </button>
                  ) : (
                    <p className="text-xs text-muted-foreground/30">Connect wallet to approve</p>
                  )}
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="p-3 rounded-lg border border-dashed border-[oklch(1_0_0_/_0.1)] bg-[oklch(1_0_0_/_0.02)]">
              <div className="flex items-start gap-2.5">
                <Key size={14} className="text-muted-foreground/30 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm text-foreground/60 font-medium">No wallet configured</p>
                  <p className="text-sm text-muted-foreground/30 mt-1 leading-relaxed">
                    Generate a wallet to give this agent autonomy. The private key is encrypted with your wallet signature and stored in ENS text records — only you can decrypt it.
                  </p>
                </div>
              </div>
            </div>

            <Button
              onClick={handleGenerateWallet}
              disabled={!isConnected || isProcessing}
              size="sm"
              className="w-full"
            >
              {isProcessing ? (
                <span className="flex items-center gap-2">
                  <Loader2 size={12} className="animate-spin" />
                  {step === "signing" && "Sign to unlock..."}
                  {step === "generating" && "Generating wallet..."}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Wallet size={12} />
                  Generate Agent Wallet
                </span>
              )}
            </Button>

            {error && (
              <div className="flex items-start gap-1.5 text-sm text-red-400">
                <AlertCircle size={10} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Encryption Info */}
      <div className="pt-3 border-t border-[oklch(1_0_0_/_0.06)]">
        <div className="flex items-center gap-2 mb-2">
          <Key size={12} className="text-muted-foreground/30" />
          <span className="text-sm font-semibold text-muted-foreground/40">Key Security</span>
        </div>
        <p className="text-sm text-muted-foreground/25 leading-relaxed">
          The agent&apos;s private key is encrypted using your wallet signature as the encryption key. It&apos;s stored in the ENS text record <span className="font-mono">agent.encryptedKey</span> — publicly visible but only decryptable by the domain owner.
        </p>
        <p className="text-sm text-muted-foreground/25 leading-relaxed mt-1.5">
          When you connect your wallet and sign the unlock message, the keys are decrypted and cached server-side so the agent can transact autonomously.
        </p>
      </div>
    </div>
  );
}
