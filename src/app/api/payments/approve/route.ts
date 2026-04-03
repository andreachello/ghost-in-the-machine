import { NextRequest } from "next/server";
import { store } from "@/lib/agent/store";
import { executeSinglePayment } from "@/lib/payments/executor";
import { buildApprovalTxData } from "@/lib/payments/ledger";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { decisionId, approverAddress } = body;

  if (!decisionId) {
    return Response.json(
      { error: "decisionId required" },
      { status: 400 }
    );
  }

  // Find the pending approval
  const pendingApprovals = store.getPendingApprovals();
  const decision = pendingApprovals.find((d) => d.id === decisionId);

  if (!decision) {
    return Response.json(
      { error: "Pending approval not found" },
      { status: 404 }
    );
  }

  // Find associated payment
  const payment = store
    .getPayments()
    .find((p) => p.decisionId === decisionId && p.status === "pending");

  if (!payment) {
    return Response.json(
      { error: "Associated payment not found" },
      { status: 404 }
    );
  }

  // For escalate_and_suspend level, return tx data for Ledger signing
  if (decision.escalationLevel === "escalate_and_suspend") {
    const txData = buildApprovalTxData(payment);
    return Response.json({
      requiresLedger: true,
      payment,
      decision,
      txData,
    });
  }

  // For pause_and_brief level, execute directly after approval
  store.updateDecision(decisionId, {
    approvedBy: approverAddress,
    approvedAt: Date.now(),
    action: "pay",
  });
  store.removeFromApprovalQueue(decisionId);

  const result = await executeSinglePayment(payment);
  return Response.json({
    requiresLedger: false,
    ...result,
    decision: { ...decision, approvedBy: approverAddress },
  });
}

export async function GET() {
  const approvals = store.getPendingApprovals();
  const enriched = approvals.map((decision) => {
    const payment = store
      .getPayments()
      .find((p) => p.decisionId === decision.id);
    const employee = store.getEmployeeBySubdomain(decision.employeeSubdomain);
    return { decision, payment, employee };
  });
  return Response.json(enriched);
}
