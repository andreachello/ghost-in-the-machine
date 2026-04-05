import { NextRequest, NextResponse } from "next/server";
import { getInstalledTools, installTool, removeTool, updateToolConfig } from "@/lib/agent-tools/registry";
import { hasAdapter, listAvailableAdapters } from "@/lib/agent-tools/adapters";
import type { AgentToolConfig } from "@/types/agent-tools";

// GET /api/ghost/tools?org=acme.eth — list installed tools
export async function GET(request: NextRequest) {
  const org = request.nextUrl.searchParams.get("org");
  if (!org) {
    return NextResponse.json({ error: "Missing org param" }, { status: 400 });
  }

  const subdomain = `ghost.${org}`;
  const tools = await getInstalledTools(subdomain);

  return NextResponse.json({
    tools: Object.values(tools.configs),
    manifest: tools.manifest,
    availableAdapters: listAvailableAdapters(),
  });
}

// POST /api/ghost/tools — install a tool
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { org, tool } = body as { org?: string; tool?: AgentToolConfig };

  if (!org || !tool?.id) {
    return NextResponse.json({ error: "Missing org or tool" }, { status: 400 });
  }

  if (!hasAdapter(tool.id)) {
    return NextResponse.json(
      { error: `No adapter available for "${tool.id}". Available: ${listAvailableAdapters().join(", ")}` },
      { status: 400 },
    );
  }

  const subdomain = `ghost.${org}`;
  try {
    await installTool(subdomain, tool);
    return NextResponse.json({ success: true, toolId: tool.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 400 },
    );
  }
}

// DELETE /api/ghost/tools — remove a tool
export async function DELETE(request: NextRequest) {
  const body = await request.json();
  const { org, toolId } = body as { org?: string; toolId?: string };

  if (!org || !toolId) {
    return NextResponse.json({ error: "Missing org or toolId" }, { status: 400 });
  }

  const subdomain = `ghost.${org}`;
  try {
    await removeTool(subdomain, toolId);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 400 },
    );
  }
}

// PATCH /api/ghost/tools — update tool config (e.g. enable/disable)
export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { org, toolId, updates } = body as {
    org?: string;
    toolId?: string;
    updates?: Partial<AgentToolConfig>;
  };

  if (!org || !toolId || !updates) {
    return NextResponse.json({ error: "Missing org, toolId, or updates" }, { status: 400 });
  }

  const subdomain = `ghost.${org}`;
  try {
    const updated = await updateToolConfig(subdomain, toolId, updates);
    return NextResponse.json({ success: true, tool: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 400 },
    );
  }
}
