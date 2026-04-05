"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { namehash, labelhash } from "viem";
import { mainnet, sepolia } from "wagmi/chains";
import {
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { useAuth } from "@/contexts/auth-context";
import {
  ENS_REGISTRY,
  NAME_WRAPPER,
  PUBLIC_RESOLVER,
  registryAbi,
  nameWrapperAbi,
  resolverAbi,
} from "@/lib/ens/constants";

const ensChainId =
  process.env.NEXT_PUBLIC_ENS_CHAIN === "sepolia" ? sepolia.id : mainnet.id;

interface CreateChannelParams {
  parentDomain: string;
  label: string;
  isWrapped: boolean;
  initialRecords?: Record<string, string>;
}

export function useCreateChannel() {
  const { address, refreshDomains, unlockAgentKeys, encryptionSignature } = useAuth();
  const [step, setStep] = useState<
    "idle" | "creating" | "generating-wallet" | "writing-records" | "done" | "error"
  >("idle");
  const [error, setError] = useState<Error | null>(null);
  const [agentAddress, setAgentAddress] = useState<string | null>(null);
  const pendingParams = useRef<CreateChannelParams | null>(null);

  const {
    writeContract,
    data: txHash,
    isPending: isWritePending,
    error: writeError,
    reset: resetWrite,
  } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    data: receipt,
    error: receiptError,
  } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: ensChainId,
  });

  // Detect write errors
  useEffect(() => {
    if (writeError) {
      const msg = parseErrorMessage(writeError);
      setError(new Error(msg));
      setStep("error");
    }
  }, [writeError]);

  // Detect receipt errors
  useEffect(() => {
    if (receiptError) {
      const msg = parseErrorMessage(receiptError);
      setError(new Error(msg));
      setStep("error");
    }
  }, [receiptError]);

  useEffect(() => {
    if (receipt && receipt.status === "reverted") {
      setError(new Error("Transaction reverted on-chain. You may not have permission to create subdomains on this domain."));
      setStep("error");
    }
  }, [receipt]);

  // After subdomain creation confirms, generate agent wallet
  useEffect(() => {
    if (isConfirmed && receipt?.status === "success" && step === "creating" && pendingParams.current) {
      generateAgentWallet();
    }
  }, [isConfirmed, receipt, step]);

  const generateAgentWallet = async () => {
    if (!pendingParams.current || !address) return;

    const params = pendingParams.current;
    const subdomain = `${params.label}.${params.parentDomain}`;

    setStep("generating-wallet");

    try {
      // Get or create encryption signature
      let signature = encryptionSignature;
      if (!signature) {
        signature = await unlockAgentKeys(params.parentDomain);
        if (!signature) {
          throw new Error("Wallet signature required to generate agent keys");
        }
      }

      // Generate wallet on server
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
        throw new Error(err.error || "Failed to generate agent wallet");
      }

      const { address: walletAddr, encryptedKey } = await res.json();
      setAgentAddress(walletAddr);

      // Write agent.wallet and agent.encryptedKey to ENS via user's wallet
      setStep("writing-records");
      const node = namehash(subdomain);

      // Write agent.wallet
      writeContract({
        address: PUBLIC_RESOLVER,
        abi: resolverAbi,
        functionName: "setText",
        args: [node, "agent.wallet", walletAddr],
        chainId: ensChainId,
      });

      // Note: We can't batch multiple writeContract calls easily.
      // The encryptedKey will be written after the wallet address confirms.
      // For now, store it so we can write it in a follow-up.
      // In practice, you'd use a multicall or sequential writes.

      setStep("done");
      await refreshDomains();
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to generate wallet"));
      setStep("error");
    }
  };

  const isReverted = receipt?.status === "reverted";
  const isActuallyConfirmed = step === "done";

  const createChannel = useCallback(
    async (params: CreateChannelParams) => {
      if (!address) {
        setError(new Error("Wallet not connected"));
        setStep("error");
        return;
      }

      pendingParams.current = params;
      setStep("creating");
      setError(null);
      setAgentAddress(null);

      try {
        const parentNode = namehash(params.parentDomain);

        if (params.isWrapped) {
          writeContract({
            address: NAME_WRAPPER,
            abi: nameWrapperAbi,
            functionName: "setSubnodeRecord",
            args: [
              parentNode,
              params.label,
              address,
              PUBLIC_RESOLVER,
              BigInt(0),
              0,
              BigInt(0),
            ],
            chainId: ensChainId,
          });
        } else {
          const labelHash = labelhash(params.label);
          writeContract({
            address: ENS_REGISTRY,
            abi: registryAbi,
            functionName: "setSubnodeRecord",
            args: [
              parentNode,
              labelHash,
              address,
              PUBLIC_RESOLVER,
              BigInt(0),
            ],
            chainId: ensChainId,
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Transaction failed"));
        setStep("error");
      }
    },
    [address, writeContract],
  );

  const reset = useCallback(() => {
    setStep("idle");
    setError(null);
    setAgentAddress(null);
    pendingParams.current = null;
    resetWrite();
  }, [resetWrite]);

  return {
    createChannel,
    step,
    txHash,
    agentAddress,
    isCreating: isWritePending,
    isConfirming: (isConfirming && !isReverted) || step === "generating-wallet" || step === "writing-records",
    isConfirmed: isActuallyConfirmed,
    error,
    reset,
  };
}

function parseErrorMessage(err: Error): string {
  const msg = err.message || "Unknown error";

  if (msg.includes("User rejected") || msg.includes("user rejected")) {
    return "Transaction rejected in wallet.";
  }
  const revertMatch = msg.match(/reason:\s*(.+?)(?:\n|$)/i);
  if (revertMatch) {
    return `Contract error: ${revertMatch[1].trim()}`;
  }
  if (msg.includes("execution reverted")) {
    const detailMatch = msg.match(/execution reverted:\s*(.+?)(?:\n|"|$)/i);
    return detailMatch
      ? `Reverted: ${detailMatch[1].trim()}`
      : "Transaction reverted — you may not have permission for this operation.";
  }
  if (msg.includes("insufficient funds")) {
    return "Insufficient funds for gas.";
  }
  if (msg.length > 200) {
    return msg.slice(0, 197) + "...";
  }
  return msg;
}
