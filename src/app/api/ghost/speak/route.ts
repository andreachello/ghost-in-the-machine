import { NextRequest, NextResponse } from "next/server";
import { speakToAgent, initAgent, getAgentState } from "@/lib/ghost/ghost-engine";
import { addMessage } from "@/lib/agent-ens/store";
import { syncToENS, isENSEnabled } from "@/lib/agent-ens/ens-sync";
import { autoSwap } from "@/lib/ghost/swap";
import { getGhostBalances } from "@/lib/ghost/tip";
import { isUnlocked, unlockAgent } from "@/lib/agent-keys/manager";
import { deriveEncryptionKey } from "@/lib/agent-keys/crypto";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { message, sender, amount, org, subdomain: subParam, encryptedKey, signature } = body as {
    message: string;
    sender?: string;
    amount?: number;
    org?: string;
    subdomain?: string;
    encryptedKey?: string;
    signature?: string;
  };

  if (!message) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }

  const orgDomain = org || "acme.eth";
  const subdomain = subParam || `ghost.${orgDomain}`;

  // Ensure agent exists
  initAgent(subdomain);

  // Unlock agent keys EARLY if provided (needed for balance reads + ENS writes)
  console.log(`[Speak] encryptedKey: ${encryptedKey ? "yes" : "no"}, signature: ${signature ? "yes" : "no"}, unlocked: ${isUnlocked(subdomain)}`);
  if (encryptedKey && signature && !isUnlocked(subdomain)) {
    try {
      const encKey = deriveEncryptionKey(signature as `0x${string}`);
      unlockAgent(subdomain, encryptedKey, encKey);
      console.log(`[Speak] Keys unlocked for ${subdomain}`);
    } catch (err) {
      console.error(`[Speak] Unlock failed:`, err);
    }
  }

  // Check if dead (with live balance)
  const agentState = await getAgentState(subdomain);
  if (agentState?.identity.status === "dead") {
    return NextResponse.json(
      { error: "Agent is dead. Send a tip to resurrect it.", state: agentState },
      { status: 410 },
    );
  }

  const result = await speakToAgent(subdomain, message, sender, amount);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 410 });
  }

  // Record ghost's response as a message
  addMessage(subdomain, {
    id: `ghost-${Date.now()}`,
    sender: subdomain,
    content: result.response,
    amount: 0,
    timestamp: Date.now(),
  });

  // Sync to ENS — await all writes before responding
  const updatedState = await getAgentState(subdomain);
  console.log(`[Speak] ENS enabled: ${isENSEnabled()}, unlocked: ${isUnlocked(subdomain)}`);
  let ensResult = null;
  if (updatedState && isENSEnabled()) {
    try {
      ensResult = await syncToENS(subdomain, updatedState);
      console.log(`[ENS Sync] ${ensResult.written} written, ${ensResult.errors.length} errors`);
    } catch (err) {
      console.error("[ENS Sync] Failed:", err);
    }
  }

  // Auto-swap USDC→ETH if needed (background, don't block response)
  if (process.env.UNISWAP_API_KEY) {
    getGhostBalances(subdomain).then((b) => {
      autoSwap(b.usdc, subdomain).then((r) => {
        if (r.swapped) console.log("[AutoSwap]", r.result);
      }).catch((err) => console.error("[AutoSwap] Error:", err));
    }).catch(() => {});
  }

  return NextResponse.json({
    response: result.response,
    llmCost: result.llmCost,
    ensEnabled: isENSEnabled(),
    state: updatedState,
  });
}
