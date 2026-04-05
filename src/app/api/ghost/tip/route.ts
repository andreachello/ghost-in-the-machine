import { NextRequest, NextResponse } from "next/server";
import { getGhostWalletAddress, getGhostBalances, verifyTip } from "@/lib/ghost/tip";
import { getGhostState } from "@/lib/ghost/ghost-engine";
import { autoSwap } from "@/lib/ghost/swap";

/**
 * GET /api/ghost/tip?org=wysdom.eth
 * Get the ghost's wallet address and balances
 */
export async function GET(request: NextRequest) {
  const org = request.nextUrl.searchParams.get("org") || "wysdom.eth";
  const subdomain = `ghost.${org}`;
  const walletAddress = getGhostWalletAddress(subdomain);
  const balances = await getGhostBalances(subdomain);

  return NextResponse.json({
    walletAddress: walletAddress || "0x0",
    balances: {
      eth: balances.eth,
      ethWei: balances.ethWei.toString(),
      usdc: balances.usdc,
      usdcRaw: balances.usdcRaw.toString(),
      walletAddress: balances.walletAddress,
    },
    hasWallet: !!walletAddress,
    tipInstructions: walletAddress
      ? `Send USDC to ${walletAddress} to keep the ghost alive`
      : "Agent wallet not configured. Owner must connect and unlock keys.",
  });
}

/**
 * POST /api/ghost/tip
 * Verify a tip transaction and trigger auto-swap
 * Body: { txHash: "0x...", org: "wysdom.eth" }
 */
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { txHash, org } = body as { txHash: string; org?: string };

  if (!txHash) {
    return NextResponse.json({ error: "txHash required" }, { status: 400 });
  }

  const orgDomain = org || "wysdom.eth";
  const subdomain = `ghost.${orgDomain}`;
  const result = await verifyTip(txHash as `0x${string}`, subdomain);

  if (!result.verified) {
    return NextResponse.json({ error: result.error, verified: false }, { status: 400 });
  }

  // Trigger auto-swap: convert 30% of USDC to ETH
  let swapStatus: { attempted: boolean; success?: boolean; error?: string; amountIn?: string; amountOut?: string; txHash?: string } = { attempted: false };

  if (!process.env.UNISWAP_API_KEY) {
    swapStatus = { attempted: false, error: "UNISWAP_API_KEY not configured" };
    console.log("[AutoSwap on tip] Skipped: no UNISWAP_API_KEY");
  } else {
    const balances = await getGhostBalances(subdomain);
    console.log(`[AutoSwap on tip] USDC balance: ${balances.usdc}, ETH balance: ${balances.eth}`);
    swapStatus.attempted = true;
    try {
      const swap = await autoSwap(balances.usdc, subdomain);
      if (swap.swapped && swap.result) {
        swapStatus = { attempted: true, success: true, amountIn: swap.result.amountIn, amountOut: swap.result.amountOut, txHash: swap.result.txHash };
        console.log(`[AutoSwap on tip] Success:`, swapStatus);
      } else {
        swapStatus = { attempted: true, success: false, error: swap.result?.error || `USDC balance ${balances.usdc} below $0.10 threshold` };
        console.log(`[AutoSwap on tip] Failed:`, swapStatus);
      }
    } catch (err) {
      swapStatus = { attempted: true, success: false, error: err instanceof Error ? err.message : String(err) };
      console.error("[AutoSwap on tip] Error:", swapStatus.error);
    }
  }

  const state = await getGhostState(orgDomain);

  return NextResponse.json({
    verified: true,
    amount: result.amount,
    token: result.token,
    sender: result.sender,
    swapStatus,
    message: `Thank you! ${result.amount} ${result.token} received.`,
  });
}
