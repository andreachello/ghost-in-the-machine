import type { ToolResult } from "@/types/agent-tools";
import { getInstalledTools, getToolConfig } from "./registry";
import { getAdapter } from "./adapters";

/**
 * Execute a tool action for an agent.
 * Validates the tool is installed and enabled, resolves the adapter, and dispatches.
 */
export async function executeTool(
  subdomain: string,
  toolId: string,
  action: string,
  params: Record<string, unknown> = {},
): Promise<ToolResult> {
  // Check tool is installed
  const tools = await getInstalledTools(subdomain);
  if (!tools.manifest.includes(toolId)) {
    return { success: false, error: `Tool "${toolId}" is not installed on ${subdomain}` };
  }

  // Check tool is enabled
  const config = tools.configs[toolId];
  if (config && !config.enabled) {
    return { success: false, error: `Tool "${toolId}" is disabled` };
  }

  // Resolve adapter
  const adapter = getAdapter(toolId);
  if (!adapter) {
    return { success: false, error: `No adapter found for tool "${toolId}"` };
  }

  return adapter.execute(action, params, subdomain);
}

/**
 * Get a quote from a tool (if supported).
 */
export async function getToolQuote(
  subdomain: string,
  toolId: string,
  params: Record<string, unknown> = {},
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  const tools = await getInstalledTools(subdomain);
  if (!tools.manifest.includes(toolId)) {
    return { success: false, error: `Tool "${toolId}" is not installed` };
  }

  const adapter = getAdapter(toolId);
  if (!adapter?.getQuote) {
    return { success: false, error: `Tool "${toolId}" does not support quotes` };
  }

  try {
    const data = await adapter.getQuote(params, subdomain);
    return { success: true, data };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}
