import { NextRequest } from "next/server";
import { executeSinglePayment } from "@/lib/payments/executor";
import { executeBatchPayment } from "@/lib/payments/batch";
import { store } from "@/lib/agent/store";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { paymentId, paymentIds, org } = body;
  const orgDomain = org || "wysdom.eth";

  // Batch execution
  if (paymentIds && Array.isArray(paymentIds)) {
    const payments = paymentIds
      .map((id: string) =>
        store.getPayments().find((p) => p.id === id && p.status === "pending")
      )
      .filter((p): p is NonNullable<typeof p> => p !== undefined);

    if (payments.length === 0) {
      return Response.json(
        { error: "No pending payments found" },
        { status: 404 }
      );
    }

    const result = await executeBatchPayment(payments, orgDomain);
    return Response.json(result);
  }

  // Single execution
  if (!paymentId) {
    return Response.json(
      { error: "paymentId or paymentIds required" },
      { status: 400 }
    );
  }

  const payment = store
    .getPayments()
    .find((p) => p.id === paymentId && p.status === "pending");

  if (!payment) {
    return Response.json(
      { error: "Pending payment not found" },
      { status: 404 }
    );
  }

  const result = await executeSinglePayment(payment, orgDomain);
  return Response.json(result);
}
