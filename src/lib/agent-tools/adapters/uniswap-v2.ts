import type { ToolAdapter, ToolResult } from "@/types/agent-tools";
import { executeSwap, getSwapQuote, autoSwap, shouldSwap } from "@/lib/ghost/swap";

export class UniswapV2Adapter implements ToolAdapter {
  id = "uniswap-v2";

  async execute(
    action: string,
    params: Record<string, unknown>,
    subdomain: string,
  ): Promise<ToolResult> {
    switch (action) {
      case "swap": {
        const amount = Number(params.amount);
        if (!amount || amount <= 0) {
          return { success: false, error: "Invalid swap amount" };
        }
        const result = await executeSwap(amount, subdomain);
        return {
          success: result.success,
          txHash: result.txHash,
          data: { amountIn: result.amountIn, amountOut: result.amountOut },
          error: result.error,
        };
      }

      case "auto-swap": {
        const usdcBalance = Number(params.usdcBalance);
        if (!usdcBalance) {
          return { success: false, error: "Missing usdcBalance param" };
        }
        const result = await autoSwap(usdcBalance, subdomain);
        return {
          success: result.swapped,
          data: { amountSwapped: result.amountSwapped, result: result.result },
        };
      }

      case "should-swap": {
        const balance = Number(params.usdcBalance);
        return { success: true, data: { shouldSwap: shouldSwap(balance) } };
      }

      default:
        return { success: false, error: `Unknown action: ${action}` };
    }
  }

  async getQuote(
    params: Record<string, unknown>,
    subdomain: string,
  ): Promise<unknown> {
    const amount = Number(params.amount);
    if (!amount || amount <= 0) throw new Error("Invalid quote amount");
    return getSwapQuote(amount, subdomain);
  }

  async healthCheck(): Promise<boolean> {
    return !!process.env.UNISWAP_API_KEY;
  }
}
