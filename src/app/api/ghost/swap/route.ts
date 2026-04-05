import { NextRequest, NextResponse } from "next/server";
import { getGhostBalances } from "@/lib/ghost/tip";
import { getSwapQuote, executeSwap, shouldSwap } from "@/lib/ghost/swap";

/**
 * GET /api/ghost/swap?org=wysdom.eth — check if swap is needed + get quote
 */
export async function GET(request: NextRequest) {
  const org = request.nextUrl.searchParams.get("org") || "wysdom.eth";
  const subdomain = `ghost.${org}`;
  const balances = await getGhostBalances(subdomain);
  const needsSwap = shouldSwap(balances.usdc);

  let quote = null;
  if (needsSwap && balances.usdc >= 1) {
    try {
      quote = await getSwapQuote(Math.min(balances.usdc, 10), subdomain);
    } catch (err) {
      quote = { error: err instanceof Error ? err.message : String(err) };
    }
  }

  return NextResponse.json({
    balances: { eth: balances.eth, usdc: balances.usdc },
    needsSwap,
    quote,
  });
}

/**
 * POST /api/ghost/swap — trigger a swap manually
 * Body: { amount?: number, org?: string }
 */
export async function POST(request: NextRequest) {
  if (!process.env.UNISWAP_API_KEY) {
    return NextResponse.json({ error: "UNISWAP_API_KEY not set" }, { status: 503 });
  }

  const body = await request.json().catch(() => ({}));
  const org = body.org || "wysdom.eth";
  const subdomain = `ghost.${org}`;
  const balances = await getGhostBalances(subdomain);

  const amount = body.amount || Math.min(balances.usdc, 10);
  if (amount <= 0 || balances.usdc < amount) {
    return NextResponse.json({
      error: `Insufficient USDC. Have: ${balances.usdc}, want to swap: ${amount}`,
    }, { status: 400 });
  }

  const result = await executeSwap(amount, subdomain);
  const newBalances = await getGhostBalances(subdomain);

  return NextResponse.json({
    ...result,
    balances: { eth: newBalances.eth, usdc: newBalances.usdc },
  });
}
