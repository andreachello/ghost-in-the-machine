import { NextRequest } from "next/server";
import { getSubdomains } from "@/lib/ens/subdomains";
import { getTextRecord } from "@/lib/ens/reader";
import { labelToColor, type AgentChannel } from "@/types/channel";

const AGENT_KEYS = ["agent.status", "agent.mood", "agent.mind", "agent.conversations"] as const;

export async function GET(request: NextRequest) {
  const domain = request.nextUrl.searchParams.get("domain") || "wysdom.eth";

  const subdomains = await getSubdomains(domain);

  const channels: AgentChannel[] = await Promise.all(
    subdomains.map(async (sub) => {
      // Read agent text records in parallel
      const records = await Promise.all(
        AGENT_KEYS.map((key) => getTextRecord(sub.name, key))
      );

      const [status, mood, mind, conversations] = records;

      return {
        name: sub.name,
        label: sub.label,
        owner: sub.owner,
        status: (status as AgentChannel["status"]) || "unknown",
        mood: mood || "",
        lastAction: mind || "",
        conversations: conversations ? parseInt(conversations, 10) : 0,
        color: labelToColor(sub.label),
      };
    })
  );

  return Response.json({ domain, channels });
}
