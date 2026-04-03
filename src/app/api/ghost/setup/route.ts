import { NextRequest, NextResponse } from "next/server";
import { registerSubdomain, registerWrappedSubdomain, getParentResolver, setResolver, PUBLIC_RESOLVER } from "@/lib/ens/subdomain";
import { setTextRecords } from "@/lib/ens/writer";
import { getTextRecord } from "@/lib/ens/reader";
import { publicClient } from "@/lib/ens/client";
import { initGhost } from "@/lib/ghost/ghost-engine";
import { stateToENSRecords } from "@/lib/agent-ens/memory";
import { getAgent } from "@/lib/agent-ens/store";

/**
 * POST /api/ghost/setup
 * One-time setup: register ghost subdomain via Name Wrapper + write initial text records.
 * Body: { org: "wysdom.eth" }
 */
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { org } = body as { org: string };

  if (!org) {
    return NextResponse.json({ error: "org required" }, { status: 400 });
  }

  if (!process.env.AGENT_PRIVATE_KEY) {
    return NextResponse.json({ error: "AGENT_PRIVATE_KEY not set" }, { status: 503 });
  }

  const subdomain = `ghost.${org}`;
  const resolver = PUBLIC_RESOLVER;
  const steps: { step: string; status: string; detail?: string }[] = [];

  try {
    // Step 1: Check resolver, set if missing
    let parentResolver = await getParentResolver(org);
    if (!parentResolver || parentResolver === "0x0000000000000000000000000000000000000000") {
      const txHash = await setResolver(org, resolver);
      await publicClient.waitForTransactionReceipt({ hash: txHash });
      steps.push({ step: "Set parent resolver", status: "ok", detail: txHash });
    } else {
      steps.push({ step: "Parent resolver", status: "ok", detail: parentResolver });
    }

    // Step 2: Register subdomain ghost.{org}
    try {
      const txHash = await registerSubdomain(org, "ghost", resolver);
      await publicClient.waitForTransactionReceipt({ hash: txHash });
      steps.push({ step: "Register subdomain", status: "ok", detail: txHash });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      steps.push({ step: "Register subdomain", status: "warning", detail: msg.slice(0, 200) });
    }

    // Step 2: Init ghost in memory
    initGhost(org);
    steps.push({ step: "Init ghost state", status: "ok" });

    // Step 3: Write initial text records to ENS
    const agent = getAgent(subdomain);
    if (agent) {
      const records = stateToENSRecords(agent);
      const testRecords = {
        "agent.status": records["agent.status"],
        "agent.mind": records["agent.mind"],
        "agent.mood": records["agent.mood"],
        "ledger.balance": records["ledger.balance"],
        "agent.alive": records["agent.alive"],
      };
      const hashes = await setTextRecords(subdomain, testRecords);
      steps.push({ step: "Write text records", status: "ok", detail: `${hashes.length} records written` });
    }

    // Step 4: Verify a record is readable
    const verifyRead = await getTextRecord(subdomain, "agent.status");
    steps.push({ step: "Verify read", status: verifyRead ? "ok" : "warning", detail: `agent.status = ${verifyRead}` });

    return NextResponse.json({
      success: true,
      subdomain,
      resolver,
      steps,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg.slice(0, 500), steps }, { status: 500 });
  }
}

/**
 * GET /api/ghost/setup?org=wysdom.eth
 */
export async function GET(request: NextRequest) {
  const org = request.nextUrl.searchParams.get("org") || "wysdom.eth";
  const subdomain = `ghost.${org}`;

  const resolver = await getParentResolver(org);
  const status = await getTextRecord(subdomain, "agent.status");
  const mind = await getTextRecord(subdomain, "agent.mind");
  const balance = await getTextRecord(subdomain, "ledger.balance");

  return NextResponse.json({
    subdomain,
    resolver,
    hasRecords: !!status,
    sample: { "agent.status": status, "agent.mind": mind, "ledger.balance": balance },
    ensConfigured: !!process.env.AGENT_PRIVATE_KEY,
  });
}
