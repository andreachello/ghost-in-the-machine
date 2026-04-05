import { NextRequest, NextResponse } from "next/server";
import { withX402, x402ResourceServer } from "@x402/next";
import { BatchFacilitatorClient, GatewayEvmScheme } from "@circle-fin/x402-batching/server";
import { getGhostState, initGhost } from "@/lib/ghost/ghost-engine";
import { autoSwap } from "@/lib/ghost/swap";
import { getGhostBalances } from "@/lib/ghost/tip";
import { privateKeyToAccount } from "viem/accounts";

// Circle Gateway — permissionless, no API key
const facilitator = new BatchFacilitatorClient();
const NETWORK = "eip155:1" as const; // Mainnet
const server = new x402ResourceServer(facilitator as unknown as import("@x402/core/server").FacilitatorClient)
  .register(NETWORK, new GatewayEvmScheme() as unknown as import("@x402/core/types").SchemeNetworkServer);

const envPrivateKey = process.env.AGENT_PRIVATE_KEY as `0x${string}` | undefined;
const ghostWallet = envPrivateKey ? privateKeyToAccount(envPrivateKey).address : "0x0";

const handler = async (request: NextRequest): Promise<NextResponse> => {
  const body = await request.json().catch(() => ({}));
  const org = body.org || "wysdom.eth";
  const subdomain = `ghost.${org}`;

  initGhost(org);

  // Auto-swap USDC→ETH in background after receiving tip
  if (process.env.UNISWAP_API_KEY) {
    getGhostBalances(subdomain).then((b) => {
      autoSwap(b.usdc, subdomain).catch(() => {});
    }).catch(() => {});
  }

  const state = await getGhostState(org);

  return NextResponse.json({
    success: true,
    message: "Thank you for the tip! The ghost lives on.",
    paidWith: "x402-nanopayment-circle-gateway",
    settlement: "Circle Gateway batched (gas-free)",
    network: NETWORK,
    ghostBalance: state?.ledger.balance,
  });
};

// $0.10 USDC tip via Circle Gateway nanopayment
export const POST = withX402(
  handler,
  {
    accepts: {
      scheme: "exact",
      network: NETWORK,
      payTo: ghostWallet as `0x${string}`,
      price: "$0.10",
    },
    description: "Tip ghost.wysdom.eth $0.10 USDC via Circle Gateway nanopayment (gas-free, batched settlement)",
  },
  server,
);

// GET: Info about tipping
export async function GET() {
  return NextResponse.json({
    description: "Tip the ghost via Circle Gateway x402 nanopayment",
    price: "$0.10 USDC",
    network: NETWORK,
    payTo: ghostWallet,
    protocol: "x402 + Circle Gateway batched settlement",
    gasless: true,
    howItWorks: [
      "1. Deposit USDC into Gateway Wallet (one-time, on Base Sepolia)",
      "2. POST to this endpoint",
      "3. Get HTTP 402 with payment requirements",
      "4. Sign EIP-3009 authorization (off-chain, zero gas)",
      "5. Retry with payment header",
      "6. Ghost receives USDC via Gateway batched settlement",
      "7. Ghost auto-swaps 10% to ETH for gas (Uniswap)",
    ],
    faucet: "https://faucet.circle.com (select Base Sepolia for testnet USDC)",
  });
}
