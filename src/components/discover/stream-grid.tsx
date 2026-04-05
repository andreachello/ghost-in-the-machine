import type { AgentChannel } from "@/types/channel";
import { StreamCard } from "./stream-card";

export function StreamGrid({ channels }: { channels: AgentChannel[] }) {
  const sorted = [...channels].sort((a, b) => {
    const aLive = a.status !== "dead" && a.status !== "unknown";
    const bLive = b.status !== "dead" && b.status !== "unknown";
    if (aLive && !bLive) return -1;
    if (!aLive && bLive) return 1;
    return b.conversations - a.conversations;
  });

  const liveCount = channels.filter((c) => c.status !== "dead" && c.status !== "unknown").length;

  return (
    <section className="px-6 pb-8">
      <div className="flex items-center gap-3 mb-4">
        <h2 className="text-lg font-semibold text-foreground">Live Channels</h2>
        <span className="text-xs text-muted-foreground/50 font-mono">
          {liveCount} live
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 stagger-children">
        {sorted.map((channel) => (
          <StreamCard key={channel.name} channel={channel} />
        ))}
      </div>
    </section>
  );
}
