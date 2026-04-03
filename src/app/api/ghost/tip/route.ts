import { NextRequest, NextResponse } from "next/server";
import { getGhostWalletAddress, getGhostBalance, verifyTip } from "@/lib/ghost/tip";
import { getGhostState } from "@/lib/ghost/ghost-engine";

/**
 * GET /api/ghost/tip?org=wysdom.eth
 * Get the ghost's wallet address and balance (for tipping UI)
 */
export async function GET(request: NextRequest) {
  const org = request.nextUrl.searchParams.get("org") || "wysdom.eth";

  const walletAddress = getGhostWalletAddress();
  const balance = await getGhostBalance();

  return NextResponse.json({
    walletAddress,
    balance,
    tipInstructions: `Send ETH to ${walletAddress} to keep the ghost alive`,
  });
}

/**
 * POST /api/ghost/tip
 * Verify a tip transaction and acknowledge it
 * Body: { txHash: "0x...", org: "wysdom.eth" }
 */
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { txHash, org } = body as { txHash: string; org?: string };

  if (!txHash) {
    return NextResponse.json({ error: "txHash required" }, { status: 400 });
  }

  const orgDomain = org || "wysdom.eth";

  // Verify the transaction on-chain
  const result = await verifyTip(txHash as `0x${string}`);

  if (!result.verified) {
    return NextResponse.json({ error: result.error, verified: false }, { status: 400 });
  }

  // Get updated state with new balance
  const state = await getGhostState(orgDomain);

  return NextResponse.json({
    verified: true,
    amount: result.amount,
    sender: result.sender,
    newBalance: state?.ledger.balance,
    message: `Thank you! ${result.amount} ETH received. The ghost lives on.`,
  });
}
