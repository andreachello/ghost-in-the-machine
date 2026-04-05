import { parseUnits, formatEther } from "viem";
import { publicClient, getMainnetWalletClient, getAgentAccount } from "@/lib/ens/client";
import { isUnlocked } from "@/lib/agent-keys/manager";
import { USDC_ADDRESS, USDC_DECIMALS } from "./tip";

const UNISWAP_API = "https://trade-api.gateway.uniswap.org";
const NATIVE_ETH = "0x0000000000000000000000000000000000000000";
const CHAIN_ID = 1; // Mainnet

// Thresholds for auto-swap
const MIN_USDC_TO_SWAP = 0.1; // only swap if USDC > $0.10

// Percentage of USDC to swap on each trigger
const SWAP_PERCENTAGE = 0.3; // 30%

function canSign(subdomain: string): boolean {
  return isUnlocked(subdomain) || !!(process.env.AGENT_PRIVATE_KEY && subdomain.startsWith("ghost."));
}

async function uniswapFetch(path: string, body: object) {
  const apiKey = process.env.UNISWAP_API_KEY;
  if (!apiKey) throw new Error("UNISWAP_API_KEY not set");

  const res = await fetch(`${UNISWAP_API}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Uniswap API ${res.status}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

/**
 * Check if the ghost should swap USDC for ETH
 */
export function shouldSwap(usdcBalance: number): boolean {
  return usdcBalance >= MIN_USDC_TO_SWAP;
}

/**
 * Get a quote for swapping USDC to ETH
 */
export async function getSwapQuote(amountUSDC: number, subdomain?: string): Promise<{
  amountIn: string;
  amountOut: string;
  amountOutETH: string;
  quote: unknown;
}> {
  const sub = subdomain;
  if (!sub || !canSign(sub)) {
    return { amountIn: "0", amountOut: "0", amountOutETH: "0", quote: null };
  }
  const amountRaw = parseUnits(amountUSDC.toString(), USDC_DECIMALS).toString();
  const swapper = getAgentAccount(sub).address;

  const result = await uniswapFetch("/v1/quote", {
    tokenIn: USDC_ADDRESS,
    tokenInChainId: CHAIN_ID,
    tokenOut: NATIVE_ETH,
    tokenOutChainId: CHAIN_ID,
    amount: amountRaw,
    type: "EXACT_INPUT",
    swapper,
  });

  const amountOut = result.quote?.output?.amount || result.quote?.amountOut || "0";
  return {
    amountIn: `${amountUSDC} USDC`,
    amountOut,
    amountOutETH: amountOut !== "0" ? formatEther(BigInt(amountOut)) : "0",
    quote: result,
  };
}

/**
 * Execute a USDC → ETH swap via Uniswap API
 */
export async function executeSwap(amountUSDC: number, subdomain?: string): Promise<{
  success: boolean;
  txHash?: string;
  amountIn?: string;
  amountOut?: string;
  error?: string;
}> {
  if (!process.env.UNISWAP_API_KEY) {
    return { success: false, error: "UNISWAP_API_KEY not set" };
  }

  const sub = subdomain;
  if (!sub) {
    return { success: false, error: "No subdomain specified for swap" };
  }
  if (!canSign(sub)) {
    return { success: false, error: `Agent wallet not unlocked for ${sub}` };
  }

  try {
    const walletClient = getMainnetWalletClient(sub);
    const account = getAgentAccount(sub);
    const amountRaw = parseUnits(amountUSDC.toString(), USDC_DECIMALS).toString();

    console.log(`[Swap] ${sub}: ${amountUSDC} USDC → ETH via Uniswap API`);
    console.log(`[Swap] Wallet: ${account.address}`);

    // Step 1: Check approval
    const approvalCheck = await uniswapFetch("/v1/check_approval", {
      token: USDC_ADDRESS,
      amount: amountRaw,
      walletAddress: account.address,
      chainId: CHAIN_ID,
    });

    if (approvalCheck.approval) {
      console.log("[Swap] Approving USDC spend...");
      const approvalHash = await walletClient.sendTransaction({
        to: approvalCheck.approval.to as `0x${string}`,
        data: approvalCheck.approval.data as `0x${string}`,
      });
      await publicClient.waitForTransactionReceipt({ hash: approvalHash });
      console.log("[Swap] Approval confirmed:", approvalHash);
    }

    // Step 2: Get quote
    const quoteResult = await uniswapFetch("/v1/quote", {
      tokenIn: USDC_ADDRESS,
      tokenInChainId: CHAIN_ID,
      tokenOut: NATIVE_ETH,
      tokenOutChainId: CHAIN_ID,
      amount: amountRaw,
      type: "EXACT_INPUT",
      swapper: account.address,
    });

    console.log("[Swap] Got quote, routing:", quoteResult.routing);

    // Step 2b: Sign Permit2 if required by the quote
    let permitSignature: string | undefined;
    if (quoteResult.permitData) {
      console.log("[Swap] Signing Permit2...");
      permitSignature = await walletClient.signTypedData({
        domain: quoteResult.permitData.domain,
        types: quoteResult.permitData.types,
        primaryType: "PermitSingle",
        message: quoteResult.permitData.values,
      });
      console.log("[Swap] Permit2 signed");
    }

    // Step 3: Get swap calldata
    const swapBody: Record<string, unknown> = {
      quote: quoteResult.quote,
      swapper: account.address,
    };
    if (permitSignature && quoteResult.permitData) {
      swapBody.signature = permitSignature;
      swapBody.permitData = quoteResult.permitData;
    }
    const swapResult = await uniswapFetch("/v1/swap", swapBody);

    // Step 4: Execute swap transaction
    const swapTx = swapResult.swap || swapResult;
    console.log("[Swap] Executing swap tx...");
    const txHash = await walletClient.sendTransaction({
      to: swapTx.to as `0x${string}`,
      data: swapTx.data as `0x${string}`,
      value: BigInt(swapTx.value || "0"),
    });

    await publicClient.waitForTransactionReceipt({ hash: txHash });
    console.log("[Swap] Complete:", txHash);

    const ethOut = quoteResult.quote?.output?.amount
      ? formatEther(BigInt(quoteResult.quote.output.amount))
      : "unknown";

    return {
      success: true,
      txHash,
      amountIn: `${amountUSDC} USDC`,
      amountOut: `${ethOut} ETH`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[Swap] Failed:", msg);
    return { success: false, error: msg.slice(0, 300) };
  }
}

/**
 * Auto-swap: check conditions and swap if needed
 */
export async function autoSwap(usdcBalance: number, subdomain?: string): Promise<{
  swapped: boolean;
  amountSwapped?: number;
  result?: Awaited<ReturnType<typeof executeSwap>>;
}> {
  if (!shouldSwap(usdcBalance)) {
    return { swapped: false };
  }

  const amountToSwap = Math.max(usdcBalance * SWAP_PERCENTAGE, 0.05);
  console.log(`[AutoSwap] ${subdomain}: Swapping ${amountToSwap.toFixed(2)} USDC (30% of ${usdcBalance}) → ETH`);

  const result = await executeSwap(amountToSwap, subdomain);
  return { swapped: result.success, amountSwapped: amountToSwap, result };
}

export { MIN_USDC_TO_SWAP };
