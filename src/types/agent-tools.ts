// ─── Tool Capability Categories ─────────────────────────────

export type ToolCapability =
  | "swap"
  | "lend"
  | "borrow"
  | "stake"
  | "bridge"
  | "transfer"
  | "query"
  | "execute";

// ─── Tool Configuration (stored per-tool in ENS) ───────────

export interface AgentToolConfig {
  id: string;                          // e.g. "uniswap-v2"
  protocol: string;                    // e.g. "uniswap"
  version: string;                     // e.g. "2"
  name: string;                        // display name: "Uniswap V2"
  capabilities: ToolCapability[];
  endpoint?: string;                   // API base URL if applicable
  chainId: number;                     // 1 for mainnet, 11155111 for sepolia
  enabled: boolean;                    // soft-disable without removing
  addedAt: number;                     // timestamp
  config?: Record<string, string>;     // tool-specific params (e.g. slippage)
}

// ─── Runtime Tool Adapter ───────────────────────────────────

export interface ToolResult {
  success: boolean;
  txHash?: string;
  data?: Record<string, unknown>;
  error?: string;
}

export interface ToolAdapter {
  id: string;
  execute(action: string, params: Record<string, unknown>, subdomain: string): Promise<ToolResult>;
  getQuote?(params: Record<string, unknown>, subdomain: string): Promise<unknown>;
  healthCheck(): Promise<boolean>;
}

// ─── Agent Tools State (stored in ENS) ──────────────────────

export interface AgentTools {
  manifest: string[];                          // tool IDs
  configs: Record<string, AgentToolConfig>;    // keyed by tool ID
}
