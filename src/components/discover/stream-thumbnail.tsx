import type { AgentChannel } from "@/types/channel";

export function StreamThumbnail({ channel }: { channel: AgentChannel }) {
  const isDead = channel.status === "dead";
  const isLive = channel.status !== "dead" && channel.status !== "unknown";

  return (
    <div
      className={`relative aspect-video overflow-hidden rounded-t-lg ${isDead ? "opacity-50 grayscale" : ""}`}
      style={{ background: `radial-gradient(ellipse at center, color-mix(in oklch, ${channel.color} 15%, transparent) 0%, oklch(0.1 0 0) 70%)` }}
    >
      {/* Label icon */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className={`flex items-center justify-center w-16 h-16 rounded-full text-2xl font-bold uppercase ${isLive ? "animate-ghost-float" : ""}`}
          style={{
            backgroundColor: `color-mix(in oklch, ${channel.color} 20%, transparent)`,
            color: channel.color,
            boxShadow: isLive ? `0 0 30px color-mix(in oklch, ${channel.color} 30%, transparent)` : "none",
          }}
        >
          {channel.label.slice(0, 2)}
        </div>
      </div>

      {/* Active shimmer for working agents */}
      {channel.status === "working" && (
        <div className="absolute inset-0 animate-shimmer pointer-events-none" />
      )}

      {/* Bottom action text */}
      {channel.lastAction && (
        <div className="absolute bottom-5 left-0 right-0 px-2">
          <div className="bg-[oklch(0_0_0_/_0.6)] backdrop-blur-sm rounded px-2 py-1">
            <p className="text-[10px] text-white/70 truncate font-mono">
              {channel.lastAction}
            </p>
          </div>
        </div>
      )}

      {/* Mood indicator */}
      {channel.mood && isLive && (
        <div className="absolute bottom-0 left-0 right-0 h-1" style={{ backgroundColor: `color-mix(in oklch, ${channel.color} 40%, transparent)` }} />
      )}
    </div>
  );
}
