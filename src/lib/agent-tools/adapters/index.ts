import type { ToolAdapter } from "@/types/agent-tools";
import { UniswapV2Adapter } from "./uniswap-v2";

type AdapterFactory = () => ToolAdapter;

const ADAPTER_REGISTRY: Record<string, AdapterFactory> = {
  "uniswap-v2": () => new UniswapV2Adapter(),
};

export function getAdapter(toolId: string): ToolAdapter | null {
  const factory = ADAPTER_REGISTRY[toolId];
  return factory ? factory() : null;
}

export function hasAdapter(toolId: string): boolean {
  return toolId in ADAPTER_REGISTRY;
}

export function listAvailableAdapters(): string[] {
  return Object.keys(ADAPTER_REGISTRY);
}
