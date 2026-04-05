"use client";

import { useRouter } from "next/navigation";
import type { AgentChannel } from "@/types/channel";
import { StreamThumbnail } from "./stream-thumbnail";
import { LiveBadge } from "./live-badge";
import { ensNameToPath } from "@/lib/ens-path";

export function StreamCard({ channel }: { channel: AgentChannel }) {
  const router = useRouter();
  const isLive = channel.status !== "dead" && channel.status !== "unknown";

  return (
    <button
      type="button"
      onClick={() => router.push(ensNameToPath(channel.name))}
      className="group text-left w-full rounded-lg bg-[oklch(1_0_0_/_0.02)] border border-[oklch(1_0_0_/_0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[oklch(0_0_0_/_0.3)] hover:border-[oklch(1_0_0_/_0.12)] cursor-pointer"
    >
      {/* Thumbnail area */}
      <div className="relative">
        <StreamThumbnail channel={channel} />

        {/* LIVE badge */}
        <div className="absolute top-2 left-2">
          <LiveBadge isLive={isLive} />
        </div>

        {/* Conversation count */}
        {channel.conversations > 0 && (
          <div className="absolute top-2 right-2">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-[oklch(0_0_0_/_0.6)] text-white/80 backdrop-blur-sm">
              {channel.conversations} chats
            </span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 flex gap-2.5">
        {/* Avatar */}
        <div
          className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold uppercase mt-0.5"
          style={{
            backgroundColor: `color-mix(in oklch, ${channel.color} 20%, transparent)`,
            color: channel.color,
          }}
        >
          {channel.label.slice(0, 2)}
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-sm text-foreground truncate group-hover:text-[oklch(0.8_0.15_270)]">
              {channel.name}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            {channel.mood && (
              <span className="text-xs text-muted-foreground/60">
                {channel.mood}
              </span>
            )}
            {channel.status !== "unknown" && (
              <span className="text-[10px] font-mono" style={{ color: channel.color }}>
                {channel.status}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}
