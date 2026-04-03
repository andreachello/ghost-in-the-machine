import { store } from "@/lib/agent/store";

export async function GET() {
  const payments = store.getPayments().sort((a, b) => b.createdAt - a.createdAt);
  return Response.json(payments);
}
