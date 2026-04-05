import { NextRequest, NextResponse } from "next/server";
import { withX402, x402ResourceServer } from "@x402/next";
import { BatchFacilitatorClient, GatewayEvmScheme } from "@circle-fin/x402-batching/server";
import { speakToGhost, initGhost, getGhostState } from "@/lib/ghost/ghost-engine";
import { privateKeyToAccount } from "viem/accounts";
import { addMessage } from "@/lib/agent-ens/store";
import { syncToENS, isENSEnabled } from "@/lib/agent-ens/ens-sync";
import { autoSwap } from "@/lib/ghost/swap";
import { getGhostBalances } from "@/lib/ghost/tip";

// Circle Gateway facilitator — permissionless, no API key needed
const facilitator = new BatchFacilitatorClient();

// Use GatewayEvmScheme (extends ExactEvmScheme with Gateway-specific domain data)
const NETWORK = "eip155:1" as const; // Mainnet
const server = new x402ResourceServer(facilitator as unknown as import("@x402/core/server").FacilitatorClient)
  .register(NETWORK, new GatewayEvmScheme() as unknown as import("@x402/core/types").SchemeNetworkServer);

// Ghost wallet — receives USDC via Gateway batched settlement
const envPrivateKey = process.env.AGENT_PRIVATE_KEY as `0x${string}` | undefined;
const ghostWallet = envPrivateKey ? privateKeyToAccount(envPrivateKey).address : "0x0";

/**
 * POST /api/ghost/speak-paid
 * x402-protected endpoint — $0.01 USDC per query via Circle Gateway nanopayment.
 * Gas-free for the buyer. Settlement batched by Circle Gateway.
 */
const handler = async (request: NextRequest): Promise<NextResponse> => {
  const body = await request.json();
  const { message, sender, org } = body as {
    message: string;
    sender?: string;
    org?: string;
  };

  if (!message) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }

  const orgDomain = org || "wysdom.eth";
  const subdomain = `ghost.${orgDomain}`;

  initGhost(orgDomain);

  const ghost = await getGhostState(orgDomain);
  if (ghost?.identity.status === "dead") {
    return NextResponse.json(
      { error: "Ghost is dead. Its records are frozen on-chain.", state: ghost },
      { status: 410 },
    );
  }

  const result = await speakToGhost(orgDomain, message, sender);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 410 });
  }

  addMessage(subdomain, {
    id: `ghost-${Date.now()}`,
    sender: subdomain,
    content: result.response,
    amount: 0,
    timestamp: Date.now(),
  });

  // ENS sync in background
  const updatedState = await getGhostState(orgDomain);
  if (updatedState && isENSEnabled()) {
    syncToENS(subdomain, updatedState).catch((err) => {
      console.error("[ENS Sync] Failed:", err);
    });
  }

  // Auto-swap USDC→ETH in background
  if (process.env.UNISWAP_API_KEY) {
    getGhostBalances(subdomain).then((b) => {
      autoSwap(b.usdc, subdomain).catch(() => {});
    }).catch(() => {});
  }

  return NextResponse.json({
    response: result.response,
    paidWith: "x402-nanopayment-circle-gateway",
    cost: "$0.01 USDC",
    network: NETWORK,
    settlement: "Circle Gateway batched (gas-free)",
    state: updatedState,
  });
};

// Wrap with x402 — returns HTTP 402 if no valid payment
export const POST = withX402(
  handler,
  {
    accepts: {
      scheme: "exact",
      network: NETWORK,
      payTo: ghostWallet as `0x${string}`,
      price: "$0.01",
    },
    description: "Talk to ghost.wysdom.eth — $0.01 USDC nanopayment via Circle Gateway (gas-free, batched settlement)",
  },
  server,
);
