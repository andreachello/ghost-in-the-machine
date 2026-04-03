import { getAllSignals } from "@/lib/signals/queue";

export async function GET() {
  const signals = getAllSignals().sort((a, b) => b.timestamp - a.timestamp);
  return Response.json(signals);
}
