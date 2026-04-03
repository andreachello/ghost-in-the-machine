import { NextRequest, NextResponse } from "next/server";
import { getGhostState, initGhost, getAgentAddress } from "@/lib/ghost/ghost-engine";
import { stateToENSRecords } from "@/lib/agent-ens/memory";
import { getMessages } from "@/lib/agent-ens/store";
import { isENSEnabled, seedCache } from "@/lib/agent-ens/ens-sync";

let cacheSeeded = false;

export async function GET(request: NextRequest) {
  const orgDomain = request.nextUrl.searchParams.get("org") || "acme.eth";

  // Init ghost if not exists
  initGhost(orgDomain);

  // Seed ENS cache once
  if (!cacheSeeded && isENSEnabled()) {
    await seedCache(`ghost.${orgDomain}`).catch(() => {});
    cacheSeeded = true;
  }

  // Get state with live balance
  const state = await getGhostState(orgDomain);
  if (!state) {
    return NextResponse.json({ error: "Ghost not found" }, { status: 404 });
  }

  const subdomain = `ghost.${orgDomain}`;
  const messages = getMessages(subdomain).slice(-20);
  const ensRecords = stateToENSRecords(state);

  return NextResponse.json({
    state,
    ensRecords,
    messages,
    ensEnabled: isENSEnabled(),
    walletAddress: getAgentAddress(),
  });
}
