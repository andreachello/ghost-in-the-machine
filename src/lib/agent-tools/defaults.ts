import type { AgentToolConfig, AgentTools } from "@/types/agent-tools";

const CHAIN_ID = process.env.NEXT_PUBLIC_ENS_CHAIN === "sepolia" ? 11155111 : 1;

export const UNISWAP_V2_DEFAULT: AgentToolConfig = {
  id: "uniswap-v2",
  protocol: "uniswap",
  version: "2",
  name: "Uniswap V2",
  capabilities: ["swap", "query"],
  endpoint: "https://api.uniswap.org",
  chainId: CHAIN_ID,
  enabled: true,
  addedAt: Date.now(),
};

export function getDefaultTools(): AgentTools {
  return {
    manifest: [UNISWAP_V2_DEFAULT.id],
    configs: { [UNISWAP_V2_DEFAULT.id]: { ...UNISWAP_V2_DEFAULT, addedAt: Date.now() } },
  };
}
