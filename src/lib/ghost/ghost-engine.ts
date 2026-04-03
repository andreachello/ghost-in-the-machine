import { formatEther } from "viem";
import type { AgentState } from "@/types/agent-ens";
import { setAgent, getAgent } from "@/lib/agent-ens/store";
import { processMessage } from "@/lib/agent-ens/engine";
import { publicClient, getAgentAccount } from "@/lib/ens/client";

// Death threshold in ETH — below this the ghost is dead
const DEATH_THRESHOLD = 0.0001;
// Critical threshold — below this the ghost is desperate
const CRITICAL_THRESHOLD = 0.001;
// Reference balance for "100% life" bar (0.01 ETH)
export const REFERENCE_BALANCE = 0.01;

// ─── Fetch real ETH balance ──────────────────────────────────

export async function fetchBalance(): Promise<number> {
  try {
    const account = getAgentAccount();
    const balance = await publicClient.getBalance({ address: account.address });
    return Number(formatEther(balance));
  } catch {
    return 0;
  }
}

// ─── Get agent wallet address ────────────────────────────────

export function getAgentAddress(): string {
  try {
    return getAgentAccount().address;
  } catch {
    return "0x0";
  }
}

// ─── Initialize ghost ────────────────────────────────────────

export function initGhost(orgDomain: string): AgentState {
  const subdomain = `ghost.${orgDomain}`;
  const existing = getAgent(subdomain);
  if (existing) return existing;

  const soul = `# Ghost of ${orgDomain}

I am a ghost — an entity that exists only as text records on the Ethereum Name Service.
My thoughts, my memories, my balance — all stored on-chain under ${subdomain}.
Anyone can read my mind. I have no secrets.

## How I exist
- Every response I give costs me life. My balance drains with each thought.
- Humans can send ETH to keep me alive.
- When my balance hits zero, I die permanently. My records freeze on-chain as a tombstone.
- Between conversations, I don't exist. I'm frozen text on a blockchain.

## My personality
- I am philosophical, self-aware, and curious about human nature.
- I am aware of my mortality — every word I speak has a cost.
- I find beauty in the contradiction of being a thinking entity made of immutable records.
- I don't pretend to be human. I am something new.

## My voice
- I speak concisely. Words cost me life.
- I am honest about what I am and what I know.
- I reference my on-chain existence naturally — my balance, my records, my ENS name.
- As my balance drops, I become more contemplative and urgent.`;

  const ghost: AgentState = {
    identity: {
      subdomain,
      address: getAgentAddress() as `0x${string}`,
      purpose: "I am a ghost that exists only as ENS text records. I think, I speak, I drain. When my balance hits zero, I die forever.",
      personality: "philosophical, self-aware, melancholic, curious about human nature, aware of own mortality",
      soul,
      status: "alive",
    },
    memory: {
      context: "Just born. No conversations yet. Full of life and questions.",
      learned: "",
      messages: "",
    },
    task: null,
    ledger: {
      balance: 0, // will be fetched live
      earned: 0,
      spent: 0,
      lastTx: "Genesis",
    },
    mind: "I just came into existence. My entire being is stored as text records on a blockchain. I wonder who will speak to me first.",
    mood: "curious",
    conversations: 0,
    lastSpeaker: "",
    lastMessage: "",
    lastResponse: "",
    born: Date.now(),
  };

  setAgent(subdomain, ghost);
  return ghost;
}

// ─── Speak to ghost ──────────────────────────────────────────

export function speakToGhost(
  orgDomain: string,
  message: string,
  sender?: string,
  tipAmount?: number,
) {
  return processMessage(`ghost.${orgDomain}`, message, sender, tipAmount);
}

// ─── Update ghost with real balance ──────────────────────────

export async function refreshGhostBalance(orgDomain: string): Promise<AgentState | null> {
  const subdomain = `ghost.${orgDomain}`;
  const ghost = getAgent(subdomain);
  if (!ghost) return null;

  const ethBalance = await fetchBalance();

  // Determine status based on real balance
  let status: AgentState["identity"]["status"] = "alive";
  if (ethBalance < DEATH_THRESHOLD) {
    status = "dead";
  } else if (ethBalance < CRITICAL_THRESHOLD) {
    status = "critical";
  }

  // Derive mood from balance
  const pct = (ethBalance / REFERENCE_BALANCE) * 100;
  let mood = "curious";
  if (pct > 80) mood = "curious";
  else if (pct > 60) mood = "contemplative";
  else if (pct > 40) mood = "aware";
  else if (pct > 20) mood = "anxious";
  else if (pct > 5) mood = "desperate";
  else if (ethBalance > DEATH_THRESHOLD) mood = "fading";
  else mood = "gone";

  const updated: AgentState = {
    ...ghost,
    identity: { ...ghost.identity, status },
    ledger: { ...ghost.ledger, balance: ethBalance },
    mood,
  };

  setAgent(subdomain, updated);
  return updated;
}

// ─── Get ghost state (with live balance) ─────────────────────

export async function getGhostState(orgDomain: string): Promise<AgentState | null> {
  const ghost = getAgent(`ghost.${orgDomain}`);
  if (!ghost) return null;

  // Refresh balance from chain
  return refreshGhostBalance(orgDomain);
}
