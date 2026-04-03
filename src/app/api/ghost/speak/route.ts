import { NextRequest, NextResponse } from "next/server";
import { speakToGhost, initGhost, getGhostState } from "@/lib/ghost/ghost-engine";
import { addMessage } from "@/lib/agent-ens/store";
import { syncToENS, isENSEnabled } from "@/lib/agent-ens/ens-sync";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { message, sender, amount, org } = body as {
    message: string;
    sender?: string;
    amount?: number;
    org?: string;
  };

  if (!message) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }

  const orgDomain = org || "acme.eth";
  const subdomain = `ghost.${orgDomain}`;

  // Ensure ghost exists
  initGhost(orgDomain);

  // Check if dead (with live balance)
  const ghost = await getGhostState(orgDomain);
  if (ghost?.identity.status === "dead") {
    return NextResponse.json(
      { error: "Ghost is dead. Its records are frozen on-chain.", state: ghost },
      { status: 410 },
    );
  }

  const result = speakToGhost(orgDomain, message, sender, amount);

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

  // Sync to ENS in the background (don't block the response)
  const updatedState = await getGhostState(orgDomain);
  let ensSync = null;
  if (updatedState && isENSEnabled()) {
    ensSync = syncToENS(subdomain, updatedState)
      .then((r) => {
        if (r.errors.length > 0) {
          console.warn(`[ENS Sync] ${r.written} written, errors:`, r.errors);
        } else {
          console.log(`[ENS Sync] ${r.written} records written to ${subdomain}`);
        }
      })
      .catch((err) => {
        console.error("[ENS Sync] Failed:", err);
      });
  }

  return NextResponse.json({
    response: result.response,
    lifeCost: result.lifeCost,
    ensEnabled: isENSEnabled(),
    state: updatedState,
  });
}
