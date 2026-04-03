import { getFullAuditTrail } from "@/lib/agent/audit-logger";

export async function GET() {
  const decisions = getFullAuditTrail().sort(
    (a, b) => b.timestamp - a.timestamp
  );
  return Response.json(decisions);
}
