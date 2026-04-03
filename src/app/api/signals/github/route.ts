import { NextRequest } from "next/server";
import { parseGitHubWebhook } from "@/lib/signals/github";
import { processSignals } from "@/lib/signals/processor";

export async function POST(request: NextRequest) {
  const eventType = request.headers.get("x-github-event");
  if (!eventType) {
    return Response.json(
      { error: "Missing x-github-event header" },
      { status: 400 }
    );
  }

  const payload = await request.json();
  const signals = parseGitHubWebhook(eventType, payload);

  if (signals.length === 0) {
    return Response.json({ message: "No payroll signals found", signals: 0 });
  }

  const decisions = await processSignals(signals);
  return Response.json({
    message: `Processed ${signals.length} signals`,
    signals: signals.length,
    decisions: decisions.length,
  });
}
