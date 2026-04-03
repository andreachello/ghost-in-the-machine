import { NextRequest } from "next/server";
import { generateTimeSignals } from "@/lib/signals/time";
import { processSignals } from "@/lib/signals/processor";
import { store } from "@/lib/agent/store";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const period = body.period || "monthly";

  // Get all active employees from the store
  const employees = store.getEmployees();

  if (employees.length === 0) {
    return Response.json({
      message: "No active employees found",
      signals: 0,
    });
  }

  const signals = generateTimeSignals(employees, period);
  const decisions = await processSignals(signals);

  return Response.json({
    message: `Generated ${signals.length} time signals for ${employees.length} employees`,
    signals: signals.length,
    decisions: decisions.length,
  });
}
