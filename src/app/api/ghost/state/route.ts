import { NextRequest, NextResponse } from "next/server";
import { getAgentState, initAgent, getAgentAddress } from "@/lib/ghost/ghost-engine";
import { getGhostBalances, getGhostWalletAddress } from "@/lib/ghost/tip";
import { stateToENSRecords } from "@/lib/agent-ens/memory";
import { getMessages, getAgent, updateAgent } from "@/lib/agent-ens/store";
import { isENSEnabled, seedCache } from "@/lib/agent-ens/ens-sync";
import { isUnlocked, unlockAgent } from "@/lib/agent-keys/manager";
import { deriveEncryptionKey } from "@/lib/agent-keys/crypto";

let cacheSeeded = false;

/**
 * Restore wallet address + keys into the agent's in-memory state.
 * Called on every request so that the 3s polling doesn't overwrite with 0x0.
 */
function restoreWallet(
  subdomain: string,
  walletAddress?: string,
  encryptedKey?: string,
  signature?: string,
) {
  if (!walletAddress) return;

  const agent = getAgent(subdomain);
  if (!agent) return;

  // Always restore wallet address from the client
  updateAgent(subdomain, {
    identity: {
      ...agent.identity,
      address: walletAddress as `0x${string}`,
      ...(encryptedKey ? { encryptedKey } : {}),
    },
  });

  // Re-unlock keys on server if signature provided and not already unlocked
  if (signature && encryptedKey && !isUnlocked(subdomain)) {
    try {
      const encKey = deriveEncryptionKey(signature as `0x${string}`);
      unlockAgent(subdomain, encryptedKey, encKey);
      console.log(`[State] Keys unlocked for ${subdomain}`);
    } catch (err) {
      console.error(`[State] Unlock failed for ${subdomain}:`, err);
    }
  }
}

async function buildResponse(subdomain: string, overrideWallet?: string) {
  // Init agent if not exists
  initAgent(subdomain);

  // Seed ENS cache once
  if (!cacheSeeded && isENSEnabled()) {
    await seedCache(subdomain).catch(() => {});
    cacheSeeded = true;
  }

  // Get state with live balance
  const state = await getAgentState(subdomain);
  if (!state) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  const messages = getMessages(subdomain).slice(-20);
  const ensRecords = stateToENSRecords(state);

  // Get USDC balance
  let usdcBalance = 0;
  try {
    const balances = await getGhostBalances(subdomain);
    usdcBalance = balances.usdc;
  } catch { /* ignore */ }

  return NextResponse.json({
    state,
    ensRecords,
    messages,
    ensEnabled: isENSEnabled(),
    walletAddress: (() => {
      // Use getGhostWalletAddress which has correct priority:
      // unlocked keys → env private key → agent state
      const ghostAddr = getGhostWalletAddress(subdomain);
      if (ghostAddr) return ghostAddr;
      if (overrideWallet) return overrideWallet;
      const fromKeys = getAgentAddress(subdomain);
      if (fromKeys !== "0x0") return fromKeys;
      return "0x0";
    })(),
    usdcBalance,
  });
}

/**
 * GET /api/ghost/state?org=...&wallet=...&ek=...&sig=...
 * Returns ghost state. Optionally restores wallet from query params.
 */
export async function GET(request: NextRequest) {
  const orgDomain = request.nextUrl.searchParams.get("org") || "acme.eth";
  const subdomain = request.nextUrl.searchParams.get("subdomain") || `ghost.${orgDomain}`;
  const wallet = request.nextUrl.searchParams.get("wallet") || undefined;
  const ek = request.nextUrl.searchParams.get("ek") || undefined;
  const sig = request.nextUrl.searchParams.get("sig") || undefined;

  initAgent(subdomain);

  if (wallet) {
    restoreWallet(subdomain, wallet, ek, sig);
  }

  return buildResponse(subdomain, wallet);
}

/**
 * POST /api/ghost/state
 * Restore wallet from client-side localStorage and return state.
 * Body: { org, walletAddress, encryptedKey, signature }
 */
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { org, subdomain: subParam, walletAddress, encryptedKey, signature } = body;
  const orgDomain = org || "acme.eth";
  const subdomain = subParam || `ghost.${orgDomain}`;

  initAgent(subdomain);
  restoreWallet(subdomain, walletAddress, encryptedKey, signature);

  return buildResponse(subdomain, walletAddress);
}
