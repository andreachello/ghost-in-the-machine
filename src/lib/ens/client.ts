import { createPublicClient, createWalletClient, http } from "viem";
import { mainnet, sepolia, base } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import { getAgentKey, getAgentAddress as getKeyAddress, isUnlocked } from "@/lib/agent-keys/manager";

// Use mainnet by default, fallback to sepolia if NEXT_PUBLIC_ENS_CHAIN=sepolia
const isMainnet = process.env.NEXT_PUBLIC_ENS_CHAIN !== "sepolia";
const chain = isMainnet ? mainnet : sepolia;

const rpcUrl = isMainnet
  ? process.env.NEXT_PUBLIC_MAINNET_RPC_URL || "https://eth.llamarpc.com"
  : process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL || "https://rpc.sepolia.org";

const baseRpcUrl = process.env.NEXT_PUBLIC_BASE_RPC_URL || "https://mainnet.base.org";

// Env fallback for ghost agent signing
const envPrivateKey = process.env.AGENT_PRIVATE_KEY as `0x${string}` | undefined;

export const publicClient = createPublicClient({
  chain,
  transport: http(rpcUrl),
});

/** Base L2 client — used for USDC tips and swaps (cheap gas) */
export const basePublicClient = createPublicClient({
  chain: base,
  transport: http(baseRpcUrl),
});

/**
 * Get a wallet client for ENS writes.
 * Uses AGENT_PRIVATE_KEY from env.
 */
export function getAgentWalletClient(_subdomain: string) {
  const privateKey = process.env.AGENT_PRIVATE_KEY as `0x${string}`;
  if (!privateKey) throw new Error("AGENT_PRIVATE_KEY not set in env");
  const account = privateKeyToAccount(privateKey);
  return createWalletClient({
    account,
    chain,
    transport: http(rpcUrl),
  });
}

/** Get a wallet client on mainnet for agent swaps/transfers */
export function getMainnetWalletClient(subdomain: string) {
  const privateKey = getAgentPrivateKey(subdomain);
  const account = privateKeyToAccount(privateKey);
  return createWalletClient({
    account,
    chain,
    transport: http(rpcUrl),
  });
}

/**
 * Get the account for a specific agent (by subdomain).
 */
export function getAgentAccount(subdomain: string) {
  const privateKey = getAgentPrivateKey(subdomain);
  return privateKeyToAccount(privateKey);
}

/** Resolve private key: unlocked cache first, then env fallback for ghost */
function getAgentPrivateKey(subdomain: string): `0x${string}` {
  if (isUnlocked(subdomain)) {
    return getAgentKey(subdomain);
  }
  if (envPrivateKey && subdomain.startsWith("ghost.")) {
    return envPrivateKey;
  }
  return getAgentKey(subdomain); // throws with descriptive error
}

export { chain as ensChain };
