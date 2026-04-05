import { NextRequest } from "next/server";
import { formatUnits } from "viem";
import { getTreasuryBalance, mintToTreasury } from "@/lib/payments/executor";

export async function GET(request: NextRequest) {
  const org = request.nextUrl.searchParams.get("org") || "wysdom.eth";
  try {
    const balanceRaw = await getTreasuryBalance(org);
    const balance = formatUnits(balanceRaw, 6);
    return Response.json({ balance: Number(balance), balanceRaw: balanceRaw.toString() });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to fetch balance" },
      { status: 500 }
    );
  }
}

// POST to mint test USDC (development only)
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { amount } = body;

  if (!amount || amount <= 0) {
    return Response.json({ error: "Positive amount required" }, { status: 400 });
  }

  try {
    const org = body.org || "wysdom.eth";
    const txHash = await mintToTreasury(amount, org);
    return Response.json({ success: true, amount, txHash });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Mint failed" },
      { status: 500 }
    );
  }
}
