import { NextRequest } from "next/server";
import { processSignal } from "@/lib/signals/processor";
import type { Signal, SignalData } from "@/types/signal";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { targetSubdomain, type, data } = body;

  if (!targetSubdomain || !type) {
    return Response.json(
      { error: "targetSubdomain and type are required" },
      { status: 400 }
    );
  }

  const signal: Signal = {
    id: crypto.randomUUID(),
    type,
    source: "manual",
    targetSubdomain,
    timestamp: Date.now(),
    data: data || {
      kind: "human",
      action: "manual_pay",
      actor: "dashboard",
    },
    processed: false,
  };

  const decision = await processSignal(signal);

  return Response.json({
    signal,
    decision,
  });
}
