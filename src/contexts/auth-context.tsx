"use client";

import {
  createContext,
  useContext,
  useCallback,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { useAccount, useEnsName, useSignMessage } from "wagmi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { mainnet } from "wagmi/chains";
import { keccak256, toHex } from "viem";

export interface OwnedDomain {
  name: string;
  node: `0x${string}`;
  isWrapped: boolean;
}

interface AuthContextValue {
  address: `0x${string}` | undefined;
  isConnected: boolean;
  primaryEns: string | null;
  ownedDomains: OwnedDomain[];
  isLoadingEns: boolean;
  canCreateChannel: boolean;
  isOwnerOf: (domain: string) => boolean;
  refreshDomains: () => Promise<void>;
  // Agent key management
  encryptionSignature: `0x${string}` | null;
  isKeysUnlocked: boolean;
  unlockAgentKeys: (domain: string) => Promise<`0x${string}` | null>;
}

const AuthContext = createContext<AuthContextValue>({
  address: undefined,
  isConnected: false,
  primaryEns: null,
  ownedDomains: [],
  isLoadingEns: false,
  canCreateChannel: false,
  isOwnerOf: () => false,
  refreshDomains: async () => {},
  encryptionSignature: null,
  isKeysUnlocked: false,
  unlockAgentKeys: async () => null,
});

function getUnlockMessage(domain: string): string {
  return `Sign to unlock agent keys for ${domain}`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { address, isConnected } = useAccount();
  const queryClient = useQueryClient();
  const { signMessageAsync } = useSignMessage();
  const [encryptionSignature, setEncryptionSignature] = useState<`0x${string}` | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const saved = localStorage.getItem("agent-encryption-sig");
      return saved ? (saved as `0x${string}`) : null;
    } catch { return null; }
  });

  // Reverse-resolve primary ENS name
  const { data: ensName } = useEnsName({
    address,
    chainId: mainnet.id,
  });

  // Fetch owned ENS domains
  const { data: ownedDomains = [], isLoading: isLoadingEns } = useQuery<
    OwnedDomain[]
  >({
    queryKey: ["ens-owned", address],
    queryFn: async () => {
      if (!address) return [];
      const res = await fetch(
        `/api/ens/owned?address=${encodeURIComponent(address)}`,
      );
      if (!res.ok) return [];
      const data = await res.json();
      return data.domains ?? [];
    },
    enabled: !!address,
    staleTime: 5 * 60 * 1000,
  });

  // Clear signature on disconnect
  useEffect(() => {
    if (!isConnected) {
      setEncryptionSignature(null);
      try { localStorage.removeItem("agent-encryption-sig"); } catch {}
    }
  }, [isConnected]);

  const isOwnerOf = useCallback(
    (domain: string) =>
      ownedDomains.some(
        (d) => d.name.toLowerCase() === domain.toLowerCase(),
      ),
    [ownedDomains],
  );

  const refreshDomains = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["ens-owned", address] });
  }, [queryClient, address]);

  const unlockAgentKeys = useCallback(
    async (domain: string): Promise<`0x${string}` | null> => {
      if (!isConnected) return null;

      try {
        const message = getUnlockMessage(domain);
        const signature = await signMessageAsync({ message });
        setEncryptionSignature(signature);
        try { localStorage.setItem("agent-encryption-sig", signature); } catch {}
        return signature;
      } catch {
        return null;
      }
    },
    [isConnected, signMessageAsync],
  );

  const value: AuthContextValue = {
    address,
    isConnected,
    primaryEns: ensName ?? null,
    ownedDomains,
    isLoadingEns,
    canCreateChannel: ownedDomains.length > 0,
    isOwnerOf,
    refreshDomains,
    encryptionSignature,
    isKeysUnlocked: !!encryptionSignature,
    unlockAgentKeys,
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  return useContext(AuthContext);
}
