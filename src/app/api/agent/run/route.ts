import { NextRequest } from "next/server";
import { getPendingSignals } from "@/lib/signals/queue";
import { processSignal, processSignals } from "@/lib/signals/processor";
import { store } from "@/lib/agent/store";
import { getFullAuditTrail } from "@/lib/agent/audit-logger";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const { signalId } = body;

  if (signalId) {
    // Process a specific signal
    const signal = getPendingSignals().find((s) => s.id === signalId);
    if (!signal) {
      return Response.json({ error: "Signal not found" }, { status: 404 });
    }
    const decision = await processSignal(signal);
    return Response.json({ decision });
  }

  // Process all pending signals
  const pending = getPendingSignals();
  if (pending.length === 0) {
    return Response.json({ message: "No pending signals", decisions: [] });
  }

  const decisions = await processSignals(pending);
  return Response.json({
    message: `Processed ${pending.length} signals`,
    decisions,
  });
}

export async function GET() {
  return Response.json({
    pendingSignals: getPendingSignals().length,
    totalDecisions: getFullAuditTrail().length,
    pendingApprovals: store.getPendingApprovals().length,
    pendingPayments: store
      .getPayments()
      .filter((p) => p.status === "pending").length,
  });
}
