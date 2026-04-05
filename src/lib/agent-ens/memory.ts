import type { AgentState } from "@/types/agent-ens";
import type { AgentToolConfig } from "@/types/agent-tools";
import { ENS_KEYS } from "./schema";
import { keccak256, toHex } from "viem";

// ─── Convert AgentState to ENS text records ──────────────────

export function stateToENSRecords(state: AgentState): Record<string, string> {
  const records: Record<string, string> = {
    [ENS_KEYS.STATUS]: state.identity.status,
    [ENS_KEYS.PURPOSE]: state.identity.purpose,
    [ENS_KEYS.PERSONALITY]: state.identity.personality,
    [ENS_KEYS.SOUL]: state.identity.soul
      ? keccak256(toHex(state.identity.soul))
      : "",
    [ENS_KEYS.CONTEXT]: state.memory.context,
    [ENS_KEYS.LEARNED]: state.memory.learned,
    [ENS_KEYS.MESSAGES]: state.memory.messages
      ? keccak256(toHex(state.memory.messages))
      : "",
    [ENS_KEYS.TASK_CURRENT]: state.task?.description || "",
    [ENS_KEYS.TASK_STATUS]: state.task?.status || "",
    [ENS_KEYS.TASK_OUTPUT]: state.task?.output || "",
    [ENS_KEYS.BALANCE]: String(state.ledger.balance),
    [ENS_KEYS.EARNED]: String(state.ledger.earned),
    [ENS_KEYS.SPENT]: String(state.ledger.spent),
    [ENS_KEYS.LAST_TX]: state.ledger.lastTx,
    [ENS_KEYS.MIND]: state.mind,
    [ENS_KEYS.MOOD]: state.mood,
    [ENS_KEYS.CONVERSATIONS]: String(state.conversations),
    [ENS_KEYS.LAST_SPEAKER]: state.lastSpeaker,
    [ENS_KEYS.LAST_MESSAGE]: state.lastMessage,
    [ENS_KEYS.LAST_RESPONSE]: state.lastResponse,
    [ENS_KEYS.BORN]: String(state.born),
    [ENS_KEYS.ALIVE]: state.identity.status !== "dead" ? "true" : "false",
  };

  // Wallet address and encrypted key
  if (state.identity.address) {
    records["agent.wallet"] = state.identity.address;
  }
  if (state.identity.encryptedKey) {
    records["agent.encryptedKey"] = state.identity.encryptedKey;
  }

  // Serialize tools to ENS records
  if (state.tools) {
    records[ENS_KEYS.TOOLS_MANIFEST] = JSON.stringify(state.tools.manifest);
    for (const [toolId, config] of Object.entries(state.tools.configs)) {
      records[`tools.config.${toolId}`] = JSON.stringify(config);
    }
  }

  return records;
}

// ─── Convert ENS text records to AgentState ──────────────────

export function ensRecordsToState(subdomain: string, records: Record<string, string>): AgentState {
  // Parse tools from ENS records
  let tools: import("@/types/agent-tools").AgentTools | undefined;
  const manifestRaw = records[ENS_KEYS.TOOLS_MANIFEST];
  if (manifestRaw) {
    try {
      const manifest: string[] = JSON.parse(manifestRaw);
      const configs: Record<string, AgentToolConfig> = {};
      for (const toolId of manifest) {
        const configRaw = records[`tools.config.${toolId}`];
        if (configRaw) {
          try { configs[toolId] = JSON.parse(configRaw); } catch { /* skip malformed */ }
        }
      }
      tools = { manifest, configs };
    } catch { /* skip malformed manifest */ }
  }

  return {
    identity: {
      subdomain,
      address: records["agent.wallet"] as `0x${string}` | undefined,
      encryptedKey: records["agent.encryptedKey"] || undefined,
      purpose: records[ENS_KEYS.PURPOSE] || "",
      personality: records[ENS_KEYS.PERSONALITY] || "",
      soul: records[ENS_KEYS.SOUL] || "",
      status: (records[ENS_KEYS.STATUS] as AgentState["identity"]["status"]) || "alive",
    },
    memory: {
      context: records[ENS_KEYS.CONTEXT] || "",
      learned: records[ENS_KEYS.LEARNED] || "",
      messages: records[ENS_KEYS.MESSAGES] || "",
    },
    task: records[ENS_KEYS.TASK_CURRENT]
      ? {
          id: "current",
          description: records[ENS_KEYS.TASK_CURRENT],
          status: (records[ENS_KEYS.TASK_STATUS] as "pending" | "working" | "done" | "failed") || "pending",
          output: records[ENS_KEYS.TASK_OUTPUT] || "",
          assignedAt: Date.now(),
        }
      : null,
    ledger: {
      balance: Number(records[ENS_KEYS.BALANCE]) || 0,
      earned: Number(records[ENS_KEYS.EARNED]) || 0,
      spent: Number(records[ENS_KEYS.SPENT]) || 0,
      lastTx: records[ENS_KEYS.LAST_TX] || "",
    },
    tools,
    mind: records[ENS_KEYS.MIND] || "",
    mood: records[ENS_KEYS.MOOD] || "",
    conversations: Number(records[ENS_KEYS.CONVERSATIONS]) || 0,
    lastSpeaker: records[ENS_KEYS.LAST_SPEAKER] || "",
    lastMessage: records[ENS_KEYS.LAST_MESSAGE] || "",
    lastResponse: records[ENS_KEYS.LAST_RESPONSE] || "",
    born: Number(records[ENS_KEYS.BORN]) || Date.now(),
  };
}

// ─── Append to memory (compressed) ───────────────────────────

const MAX_MEMORY_LENGTH = 2000; // characters per memory field

export function appendToMemory(existing: string, newEntry: string): string {
  const combined = existing ? `${existing}\n${newEntry}` : newEntry;

  if (combined.length <= MAX_MEMORY_LENGTH) return combined;

  const lines = combined.split("\n");
  let result = "";
  for (let i = lines.length - 1; i >= 0; i--) {
    const candidate = lines.slice(i).join("\n");
    if (candidate.length > MAX_MEMORY_LENGTH) break;
    result = candidate;
  }
  return result || combined.slice(-MAX_MEMORY_LENGTH);
}

// ─── Derive mood from balance percentage ─────────────────────

export function deriveMood(balance: number, startingBalance: number): string {
  const pct = (balance / startingBalance) * 100;
  if (pct > 80) return "curious";
  if (pct > 60) return "contemplative";
  if (pct > 40) return "aware";
  if (pct > 20) return "anxious";
  if (pct > 10) return "desperate";
  if (pct > 0) return "fading";
  return "gone";
}
