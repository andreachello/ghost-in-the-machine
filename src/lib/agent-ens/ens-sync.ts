import { setTextRecord } from "@/lib/ens/writer";
import { getTextRecord } from "@/lib/ens/reader";
import type { AgentState } from "@/types/agent-ens";
import { stateToENSRecords } from "./memory";

// ─── Check if ENS writing is available ───────────────────────

export function isENSEnabled(): boolean {
  return !!(process.env.AGENT_PRIVATE_KEY && (process.env.NEXT_PUBLIC_MAINNET_RPC_URL || process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL));
}

// All record keys the ghost uses
const ALL_KEYS = [
  "agent.status",
  "agent.mood",
  "agent.mind",
  "agent.lastResponse",
  "agent.lastMessage",
  "agent.lastSpeaker",
  "agent.conversations",
  "agent.alive",
  "ledger.balance",
  "ledger.earned",
  "ledger.spent",
  "ledger.lastTx",
  "memory.context",
  "memory.messages",
  "memory.learned",
  "agent.purpose",
  "agent.personality",
  "agent.born",
  "agent.soul",
];

// Cache of last written values — only write if changed
const lastWritten: Record<string, Record<string, string>> = {};

// ─── Sync changed records to ENS ─────────────────────────────

export async function syncToENS(
  subdomain: string,
  state: AgentState,
): Promise<{ written: number; skipped: number; errors: string[] }> {
  if (!isENSEnabled()) {
    return { written: 0, skipped: 0, errors: ["ENS not enabled"] };
  }

  const allRecords = stateToENSRecords(state);
  const prev = lastWritten[subdomain] || {};

  // Find which records actually changed
  const changedKeys = ALL_KEYS.filter((key) => {
    const newVal = allRecords[key];
    return newVal !== undefined && newVal !== prev[key];
  });

  if (changedKeys.length === 0) {
    return { written: 0, skipped: ALL_KEYS.length, errors: [] };
  }

  let written = 0;
  const errors: string[] = [];

  for (const key of changedKeys) {
    const value = allRecords[key];
    try {
      await setTextRecord(subdomain, key, value);
      // Update cache
      if (!lastWritten[subdomain]) lastWritten[subdomain] = {};
      lastWritten[subdomain][key] = value;
      written++;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${key}: ${msg.slice(0, 100)}`);
      // If first write fails, likely auth/gas issue — abort
      if (written === 0 && errors.length >= 1) break;
    }
  }

  return { written, skipped: ALL_KEYS.length - changedKeys.length, errors };
}

// ─── Read all records from ENS ───────────────────────────────

export async function readFromENS(
  subdomain: string,
): Promise<Record<string, string> | null> {
  if (!isENSEnabled()) return null;

  try {
    const status = await getTextRecord(subdomain, "agent.status");
    if (!status) return null;

    const records: Record<string, string> = {};
    const results = await Promise.allSettled(
      ALL_KEYS.map((key) => getTextRecord(subdomain, key))
    );

    ALL_KEYS.forEach((key, i) => {
      const result = results[i];
      if (result.status === "fulfilled" && result.value) {
        records[key] = result.value;
      }
    });

    // Seed the cache so first sync only writes what's different from on-chain
    lastWritten[subdomain] = { ...records };

    return records;
  } catch {
    return null;
  }
}

// ─── Seed cache from on-chain (call once on startup) ─────────

export async function seedCache(subdomain: string): Promise<void> {
  await readFromENS(subdomain);
}
