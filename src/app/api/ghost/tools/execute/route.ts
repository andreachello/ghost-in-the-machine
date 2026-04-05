import { NextRequest, NextResponse } from "next/server";
import { executeTool, getToolQuote } from "@/lib/agent-tools/executor";

// POST /api/ghost/tools/execute — execute a tool action
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { org, toolId, action, params } = body as {
    org?: string;
    toolId?: string;
    action?: string;
    params?: Record<string, unknown>;
  };

  if (!org || !toolId || !action) {
    return NextResponse.json(
      { error: "Missing org, toolId, or action" },
      { status: 400 },
    );
  }

  const subdomain = `ghost.${org}`;

  // Special case: "quote" action uses getToolQuote
  if (action === "quote") {
    const result = await getToolQuote(subdomain, toolId, params || {});
    return NextResponse.json(result);
  }

  const result = await executeTool(subdomain, toolId, action, params || {});
  return NextResponse.json(result);
}
