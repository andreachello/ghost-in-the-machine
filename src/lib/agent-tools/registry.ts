import { getTextRecord } from "@/lib/ens/reader";
import { setTextRecord } from "@/lib/ens/writer";
import { ENS_KEYS } from "@/lib/agent-ens/schema";
import type { AgentToolConfig, AgentTools } from "@/types/agent-tools";
import { getDefaultTools } from "./defaults";

// ─── Tool config ENS key helper ─────────────────────────────

export function toolConfigKey(toolId: string): string {
  return `tools.config.${toolId}`;
}

// ─── Read installed tools from ENS ──────────────────────────

export async function getInstalledTools(subdomain: string): Promise<AgentTools> {
  const manifestRaw = await getTextRecord(subdomain, ENS_KEYS.TOOLS_MANIFEST);
  if (!manifestRaw) return getDefaultTools();

  let manifest: string[];
  try {
    manifest = JSON.parse(manifestRaw);
  } catch {
    return getDefaultTools();
  }

  const configs: Record<string, AgentToolConfig> = {};
  const results = await Promise.allSettled(
    manifest.map((id) => getTextRecord(subdomain, toolConfigKey(id)))
  );

  manifest.forEach((id, i) => {
    const result = results[i];
    if (result.status === "fulfilled" && result.value) {
      try { configs[id] = JSON.parse(result.value); } catch { /* skip */ }
    }
  });

  return { manifest, configs };
}

// ─── Read a single tool config ──────────────────────────────

export async function getToolConfig(subdomain: string, toolId: string): Promise<AgentToolConfig | null> {
  const raw = await getTextRecord(subdomain, toolConfigKey(toolId));
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

// ─── Install a tool ─────────────────────────────────────────

export async function installTool(subdomain: string, config: AgentToolConfig): Promise<void> {
  const tools = await getInstalledTools(subdomain);

  if (tools.manifest.includes(config.id)) {
    throw new Error(`Tool "${config.id}" is already installed`);
  }

  // Update manifest
  const newManifest = [...tools.manifest, config.id];
  await setTextRecord(subdomain, ENS_KEYS.TOOLS_MANIFEST, JSON.stringify(newManifest));

  // Write tool config
  await setTextRecord(subdomain, toolConfigKey(config.id), JSON.stringify(config));
}

// ─── Remove a tool ──────────────────────────────────────────

export async function removeTool(subdomain: string, toolId: string): Promise<void> {
  const tools = await getInstalledTools(subdomain);

  if (!tools.manifest.includes(toolId)) {
    throw new Error(`Tool "${toolId}" is not installed`);
  }

  // Update manifest
  const newManifest = tools.manifest.filter((id) => id !== toolId);
  await setTextRecord(subdomain, ENS_KEYS.TOOLS_MANIFEST, JSON.stringify(newManifest));

  // Clear tool config record
  await setTextRecord(subdomain, toolConfigKey(toolId), "");
}

// ─── Update a tool config ───────────────────────────────────

export async function updateToolConfig(
  subdomain: string,
  toolId: string,
  updates: Partial<AgentToolConfig>,
): Promise<AgentToolConfig> {
  const existing = await getToolConfig(subdomain, toolId);
  if (!existing) throw new Error(`Tool "${toolId}" not found`);

  const updated: AgentToolConfig = { ...existing, ...updates, id: toolId };
  await setTextRecord(subdomain, toolConfigKey(toolId), JSON.stringify(updated));
  return updated;
}
