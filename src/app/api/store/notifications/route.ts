import { store } from "@/lib/agent/store";

export async function GET() {
  const notifications = store
    .getNotifications()
    .sort((a, b) => b.timestamp - a.timestamp);
  return Response.json(notifications);
}
