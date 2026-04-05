import { NextRequest, NextResponse } from "next/server";
import { paidGhostQuery, getGatewayBalances, depositToGateway } from "@/lib/ghost/x402-client";

/**
 * POST /api/ghost/demo-agent
 * Demonstrates agent-to-agent commerce via Circle Gateway nanopayments.
 * A "researcher" agent pays $0.01 USDC (gas-free) to query the ghost.
 *
 * Body: { question: string, agentSubdomain?: string }
 */
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { question, agentSubdomain } = body as {
    question: string;
    agentSubdomain?: string;
  };

  if (!question) {
    return NextResponse.json({ error: "question required" }, { status: 400 });
  }

  const agent = agentSubdomain || "researcher.wysdom.eth";
  const speakUrl = `${request.nextUrl.origin}/api/ghost/speak-paid`;

  try {
    // Check Gateway balance first
    const balances = await getGatewayBalances(agent);

    const result = await paidGhostQuery(speakUrl, question, agent);

    return NextResponse.json({
      agent,
      question,
      ghostResponse: result.response,
      paymentMethod: "Circle Gateway x402 nanopayment",
      cost: result.cost,
      network: "eip155:84532 (Base Sepolia)",
      settlement: "Batched by Circle Gateway (gas-free)",
      gatewayBalance: balances,
      description: "This agent autonomously paid $0.01 USDC to query the ghost — zero gas, settled by Circle Gateway in batch.",
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

/**
 * GET /api/ghost/demo-agent
 * Info about the agent-to-agent commerce demo
 */
export async function GET() {
  return NextResponse.json({
    description: "Agent-to-agent commerce via Circle Gateway nanopayments",
    protocol: "x402 + Circle Gateway batched settlement",
    network: "Base Sepolia (testnet)",
    flow: [
      "1. Researcher agent needs to ask the ghost a question",
      "2. Agent deposits USDC into Gateway Wallet (one-time, on-chain)",
      "3. Agent calls POST /api/ghost/speak-paid with the question",
      "4. Server returns HTTP 402 with Circle Gateway payment requirements",
      "5. Agent's GatewayClient signs EIP-3009 authorization (off-chain, zero gas)",
      "6. Agent retries with signed payment header → ghost responds",
      "7. Ghost earns $0.01 USDC per query (settled by Gateway in batch)",
      "8. Ghost auto-swaps USDC → ETH on Uniswap to pay gas for ENS writes",
      "9. Ghost stays alive as long as agents keep paying for queries",
    ],
    setup: {
      faucet: "https://faucet.circle.com (Base Sepolia testnet USDC + ETH)",
      deposit: "Agent must deposit USDC into Gateway Wallet first (one on-chain tx)",
      noApiKey: "No Circle API key needed — Gateway is fully permissionless",
    },
    tryIt: "POST /api/ghost/demo-agent with { question: 'What is consciousness?' }",
  });
}
