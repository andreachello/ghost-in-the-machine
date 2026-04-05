"use client";

import { useRouter } from "next/navigation";
import type { AgentChannel } from "@/types/channel";
import { LiveBadge } from "./live-badge";
import { ensNameToPath } from "@/lib/ens-path";

export function FeaturedStream({ channel }: { channel: AgentChannel }) {
  const router = useRouter();
  const isLive = channel.status !== "dead" && channel.status !== "unknown";

  return (
    <section className="relative mx-6 mt-6 rounded-xl overflow-hidden border border-[oklch(1_0_0_/_0.06)]">
      {/* Background glow */}
      <div
        className="absolute inset-0 opacity-20 blur-[80px]"
        style={{ background: `radial-gradient(ellipse at 30% 50%, ${channel.color}, transparent 70%)` }}
      />

      <div className="relative flex flex-col lg:flex-row min-h-[280px]">
        {/* Left: Visualization */}
        <div
          className="flex-1 flex items-center justify-center p-8"
          style={{ background: `radial-gradient(ellipse at center, color-mix(in oklch, ${channel.color} 10%, transparent) 0%, transparent 70%)` }}
        >
          <div
            className={`flex items-center justify-center w-28 h-28 rounded-full text-5xl font-bold uppercase ${isLive ? "animate-ghost-float" : ""}`}
            style={{
              backgroundColor: `color-mix(in oklch, ${channel.color} 15%, transparent)`,
              color: channel.color,
              boxShadow: isLive
                ? `0 0 60px color-mix(in oklch, ${channel.color} 30%, transparent), 0 0 120px color-mix(in oklch, ${channel.color} 10%, transparent)`
                : "none",
            }}
          >
            {channel.label.slice(0, 2)}
          </div>
        </div>

        {/* Right: Info */}
        <div className="lg:w-[40%] flex flex-col justify-center p-6 lg:p-8 bg-[oklch(0_0_0_/_0.3)] backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-3">
            <LiveBadge isLive={isLive} />
            <span
              className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: `color-mix(in oklch, ${channel.color} 20%, transparent)`,
                color: channel.color,
              }}
            >
              {channel.label}
            </span>
          </div>

          <h2 className="font-mono text-xl font-bold text-foreground mb-1">
            {channel.name}
          </h2>

          {channel.mood && (
            <p className="text-sm text-muted-foreground/60 mb-2 italic">
              feeling {channel.mood}
            </p>
          )}

          {channel.lastAction && (
            <p className="text-xs text-muted-foreground/50 mb-4 line-clamp-2 font-mono">
              {channel.lastAction}
            </p>
          )}

          {/* Stats */}
          <div className="flex gap-6 mb-5 text-xs">
            <div>
              <div className="text-muted-foreground/40 mb-0.5">Status</div>
              <div className="font-mono text-foreground capitalize">{channel.status}</div>
            </div>
            <div>
              <div className="text-muted-foreground/40 mb-0.5">Conversations</div>
              <div className="font-mono text-foreground">{channel.conversations}</div>
            </div>
            <div>
              <div className="text-muted-foreground/40 mb-0.5">Owner</div>
              <div className="font-mono text-foreground/60 truncate max-w-[120px]">
                {channel.owner.slice(0, 6)}...{channel.owner.slice(-4)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push(ensNameToPath(channel.name))}
            className="self-start px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: `color-mix(in oklch, ${channel.color} 25%, transparent)`,
              color: channel.color,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = `color-mix(in oklch, ${channel.color} 40%, transparent)`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = `color-mix(in oklch, ${channel.color} 25%, transparent)`;
            }}
          >
            Watch Stream
          </button>
        </div>
      </div>
    </section>
  );
}
