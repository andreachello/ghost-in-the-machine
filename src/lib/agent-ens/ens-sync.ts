import { setTextRecord, setTextRecordsBatch } from "@/lib/ens/writer";
import { getTextRecord } from "@/lib/ens/reader";
import { publicClient } from "@/lib/ens/client";
import type { AgentState } from "@/types/agent-ens";
import { stateToENSRecords, ensRecordsToState } from "./memory";
import { setAgent } from "./store";
import { toolConfigKey } from "@/lib/agent-tools/registry";

// ─── Check if ENS writing is available ───────────────────────

export function isENSEnabled(): boolean {
  return !!(process.env.NEXT_PUBLIC_MAINNET_RPC_URL || process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL);
}

// Static record keys the ghost uses
const STATIC_KEYS = [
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
  "tools.manifest",
  "agent.wallet",
  "agent.encryptedKey",
];

/** Build full key list including dynamic tools.config.* keys from state */
function getAllKeys(state?: AgentState): string[] {
  const keys = [...STATIC_KEYS];
  if (state?.tools) {
    for (const toolId of state.tools.manifest) {
      keys.push(toolConfigKey(toolId));
    }
  }
  return keys;
}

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
  const allKeys = getAllKeys(state);

  // AGGRESSIVE: Write ALL records every time, no caching, no diffing
  const keysToWrite = allKeys.filter((key) => {
    const val = allRecords[key];
    return val !== undefined && val !== "";
  });

  console.log(`[ENS Sync] WRITING ${keysToWrite.length} records for ${subdomain} via multicall`);

  // Build records object for batch write
  const recordsToWrite: Record<string, string> = {};
  for (const key of keysToWrite) {
    recordsToWrite[key] = allRecords[key];
  }

  const errors: string[] = [];
  let written = 0;

  try {
    // Single multicall transaction for ALL records
    const txHash = await setTextRecordsBatch(subdomain, recordsToWrite);
    console.log(`[ENS Sync] Multicall sent, waiting for confirmation...`);

    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash, timeout: 120_000 });
    if (receipt.status === "success") {
      written = keysToWrite.length;
      console.log(`[ENS Sync] ✓ ALL ${written} records CONFIRMED in block ${receipt.blockNumber} (gas: ${receipt.gasUsed})`);
    } else {
      errors.push("multicall reverted on-chain");
      console.error(`[ENS Sync] ✗ Multicall REVERTED in block ${receipt.blockNumber}`);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[ENS Sync] ✗ Multicall failed: ${msg.slice(0, 200)}`);
    errors.push(msg.slice(0, 100));
  }

  return { written, skipped: 0, errors };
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

    // First pass: read all static keys
    const staticResults = await Promise.allSettled(
      STATIC_KEYS.map((key) => getTextRecord(subdomain, key))
    );

    STATIC_KEYS.forEach((key, i) => {
      const result = staticResults[i];
      if (result.status === "fulfilled" && result.value) {
        records[key] = result.value;
      }
    });

    // Second pass: if manifest exists, read tool config keys
    const manifestRaw = records["tools.manifest"];
    if (manifestRaw) {
      try {
        const manifest: string[] = JSON.parse(manifestRaw);
        const toolKeys = manifest.map((id) => toolConfigKey(id));
        const toolResults = await Promise.allSettled(
          toolKeys.map((key) => getTextRecord(subdomain, key))
        );
        toolKeys.forEach((key, i) => {
          const result = toolResults[i];
          if (result.status === "fulfilled" && result.value) {
            records[key] = result.value;
          }
        });
      } catch { /* malformed manifest, skip tool configs */ }
    }

    // Don't seed lastWritten — we want all records to be written fresh
    // lastWritten[subdomain] = { ...records };

    return records;
  } catch {
    return null;
  }
}

// ─── Seed cache from on-chain (call once on startup) ─────────

export async function seedCache(subdomain: string): Promise<void> {
  const records = await readFromENS(subdomain);
  if (records) {
    const state = ensRecordsToState(subdomain, records);
    setAgent(subdomain, state);
  }
}
