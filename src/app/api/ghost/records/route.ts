import { NextRequest, NextResponse } from "next/server";
import { readFromENS, isENSEnabled } from "@/lib/agent-ens/ens-sync";
import { getTextRecord } from "@/lib/ens/reader";
import { ALL_ENS_KEYS } from "@/lib/agent-ens/schema";

/**
 * GET /api/ghost/records?name=ghost.wysdom.eth
 * Read ghost records directly from ENS on Sepolia.
 */
export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name");
  if (!name) {
    return NextResponse.json({ error: "name param required" }, { status: 400 });
  }

  // Read all keys from ENS
  const records: Record<string, string> = {};
  const results = await Promise.allSettled(
    ALL_ENS_KEYS.map((key) => getTextRecord(name, key))
  );

  ALL_ENS_KEYS.forEach((key, i) => {
    const result = results[i];
    if (result.status === "fulfilled" && result.value) {
      records[key] = result.value;
    }
  });

  const hasRecords = Object.keys(records).length > 0;

  return NextResponse.json({
    name,
    records,
    hasRecords,
    ensEnabled: isENSEnabled(),
  });
}
