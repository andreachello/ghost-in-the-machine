import { createPublicClient, createWalletClient, http } from "viem";
import { mainnet, sepolia } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";

// Use mainnet by default, fallback to sepolia if NEXT_PUBLIC_ENS_CHAIN=sepolia
const isMainnet = process.env.NEXT_PUBLIC_ENS_CHAIN !== "sepolia";
const chain = isMainnet ? mainnet : sepolia;

const rpcUrl = isMainnet
  ? process.env.NEXT_PUBLIC_MAINNET_RPC_URL || "https://eth.llamarpc.com"
  : process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL || "https://rpc.sepolia.org";

export const publicClient = createPublicClient({
  chain,
  transport: http(rpcUrl),
});

// Server-side wallet client for agent operations
export function getAgentWalletClient() {
  const privateKey = process.env.AGENT_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("AGENT_PRIVATE_KEY not configured");
  }
  const account = privateKeyToAccount(privateKey as `0x${string}`);
  return createWalletClient({
    account,
    chain,
    transport: http(rpcUrl),
  });
}

export function getAgentAccount() {
  const privateKey = process.env.AGENT_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("AGENT_PRIVATE_KEY not configured");
  }
  return privateKeyToAccount(privateKey as `0x${string}`);
}

export { chain as ensChain };
