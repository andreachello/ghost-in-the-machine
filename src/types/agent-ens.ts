// ─── Agent Identity ──────────────────────────────────────────

export type AgentStatus = "alive" | "working" | "idle" | "critical" | "dead";

export interface AgentIdentity {
  subdomain: string;        // e.g. "ghost.acme.eth" or "researcher.acme.eth"
  address?: `0x${string}`;
  encryptedKey?: string;    // AES-256-GCM encrypted private key (stored in ENS)
  purpose: string;
  personality: string;
  soul: string;             // markdown document defining the agent's core identity
  status: AgentStatus;
}

// ─── Agent Memory (ENS text records) ─────────────────────────

export interface AgentMemory {
  context: string;          // current working context
  learned: string;          // accumulated knowledge
  messages: string;         // conversation log (input + output pairs)
}

// ─── Agent Task ──────────────────────────────────────────────

export interface AgentTask {
  id: string;
  description: string;
  status: "pending" | "working" | "done" | "failed";
  output: string;
  assignedAt: number;
  completedAt?: number;
}

// ─── Agent Ledger ────────────────────────────────────────────

export interface AgentLedger {
  balance: number;          // current USDC balance (or life for ghost)
  earned: number;           // lifetime earnings
  spent: number;            // lifetime spend
  lastTx: string;           // description of last transaction
}

// ─── Full Agent State ────────────────────────────────────────

export interface AgentState {
  identity: AgentIdentity;
  memory: AgentMemory;
  task: AgentTask | null;
  ledger: AgentLedger;
  tools?: import("./agent-tools").AgentTools;
  conversations: number;
  lastSpeaker: string;
  lastMessage: string;        // last human message received
  lastResponse: string;       // last ghost response given
  mind: string;             // inner monologue / current thought
  mood: string;
  born: number;             // timestamp
}

// ─── Nanopayment ─────────────────────────────────────────────

export interface NanoPayment {
  id: string;
  from: string;             // subdomain
  to: string;               // subdomain
  amount: number;           // USDC amount
  purpose: string;
  timestamp: number;
}

// ─── Agent Message ───────────────────────────────────────────

export interface AgentMessage {
  id: string;
  sender: string;           // address or "user" or agent subdomain
  content: string;
  amount: number;           // 0 for free, >0 for tipped
  timestamp: number;
}

// ─── Engine Response ─────────────────────────────────────────

export interface EngineResponse {
  response: string;
  stateUpdates: Partial<AgentState>;
  payments?: NanoPayment[];  // any agent-to-agent payments triggered
  llmCost?: number;          // USDC cost of LLM API call
}
