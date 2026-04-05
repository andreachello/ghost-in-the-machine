"use client";

import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useChannels } from "@/contexts/channels-context";
import { useAuth } from "@/contexts/auth-context";
import { labelToColor } from "@/types/channel";
import { CreateChannelDialog } from "./create-channel-dialog";
import type { AgentChannel } from "@/types/channel";
import { ensNameToPath } from "@/lib/ens-path";

const STATUS_DOT: Record<string, string> = {
  alive: "oklch(0.7 0.18 150)",
  working: "oklch(0.7 0.15 270)",
  idle: "oklch(0.7 0.15 80)",
  critical: "oklch(0.7 0.2 30)",
  dead: "oklch(0.4 0 0)",
  unknown: "oklch(0.5 0 0)",
};

function SidebarEntry({
  channel,
  collapsed,
  active,
  onClick,
}: {
  channel: AgentChannel;
  collapsed: boolean;
  active: boolean;
  onClick: () => void;
}) {
  const isLive = channel.status !== "dead" && channel.status !== "unknown";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-3 py-2 transition-colors cursor-pointer ${
        active
          ? "bg-[oklch(1_0_0_/_0.08)]"
          : "hover:bg-[oklch(1_0_0_/_0.04)]"
      }`}
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold uppercase"
          style={{
            backgroundColor: `color-mix(in oklch, ${channel.color} 20%, transparent)`,
            color: channel.color,
          }}
        >
          {channel.label.slice(0, 2)}
        </div>
        {/* Status dot */}
        <div
          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[oklch(0.12_0_0)] ${isLive ? "animate-pulse" : ""}`}
          style={{ backgroundColor: STATUS_DOT[channel.status] || STATUS_DOT.unknown }}
        />
      </div>

      {/* Name & stats */}
      {!collapsed && (
        <div className="min-w-0 flex-1 flex items-center justify-between">
          <span className="text-xs font-medium text-foreground/80 truncate">
            {channel.label}
          </span>
          {isLive && channel.conversations > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
              <span className="text-[10px] text-muted-foreground/50 font-mono">
                {channel.conversations}
              </span>
            </div>
          )}
        </div>
      )}
    </button>
  );
}

export function AgentSidebar() {
  const { domain, channels, loading, setDomain } = useChannels();
  const { canCreateChannel, ownedDomains } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const liveChannels = channels.filter(
    (c) => c.status !== "dead" && c.status !== "unknown",
  );
  const offlineChannels = channels.filter(
    (c) => c.status === "dead" || c.status === "unknown",
  );

  // Domain-level channel for the "Recommended Channels" section
  const domainChannel: AgentChannel = {
    name: domain,
    label: domain.split(".")[0],
    owner: channels[0]?.owner || "",
    status: liveChannels.length > 0 ? "alive" : "unknown",
    mood: `${channels.length} agents`,
    lastAction: "",
    conversations: channels.reduce((s, c) => s + c.conversations, 0),
    color: labelToColor(domain.split(".")[0]),
  };

  return (
    <aside
      className="shrink-0 border-r border-[oklch(1_0_0_/_0.06)] bg-[oklch(0.12_0_0)] flex flex-col transition-all duration-200 overflow-hidden"
      style={{ width: collapsed ? 60 : 240 }}
    >
      {/* Toggle */}
      <div className="flex items-center justify-between px-3 h-10 shrink-0">
        {!collapsed && (
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50">
            For You
          </span>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="p-1 rounded hover:bg-[oklch(1_0_0_/_0.06)] text-muted-foreground/50 cursor-pointer"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Your Domains section (for ENS owners) */}
        {canCreateChannel && !collapsed && (
          <>
            <div className="px-3 pt-1 pb-1">
              <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/30">
                Your Domains
              </span>
            </div>
            {ownedDomains.map((d) => (
              <button
                key={d.name}
                type="button"
                onClick={() => setDomain(d.name)}
                className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                  domain === d.name
                    ? "bg-[oklch(1_0_0_/_0.08)] text-foreground/90"
                    : "text-muted-foreground/60 hover:bg-[oklch(1_0_0_/_0.04)]"
                }`}
              >
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold uppercase"
                  style={{
                    backgroundColor: `color-mix(in oklch, ${labelToColor(d.name.split(".")[0])} 20%, transparent)`,
                    color: labelToColor(d.name.split(".")[0]),
                  }}
                >
                  {d.name.slice(0, 2)}
                </div>
                <span className="font-mono truncate">{d.name}</span>
              </button>
            ))}
            <CreateChannelDialog />
            <div className="mx-3 my-2 border-t border-[oklch(1_0_0_/_0.06)]" />
          </>
        )}

        {/* Recommended Channels section */}
        {!collapsed && (
          <div className="px-3 pt-1 pb-1">
            <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/30">
              Recommended Channels
            </span>
          </div>
        )}

        <SidebarEntry
          channel={domainChannel}
          collapsed={collapsed}
          active={pathname === "/" || pathname === ensNameToPath(domain)}
          onClick={() => router.push("/")}
        />

        {/* Divider */}
        <div className="mx-3 my-2 border-t border-[oklch(1_0_0_/_0.06)]" />

        {/* Live Streams section */}
        {!collapsed && (
          <div className="px-3 pt-1 pb-1 flex items-center gap-1.5">
            <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/30">
              Live Streams
            </span>
            {liveChannels.length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            )}
          </div>
        )}

        {loading ? (
          <div className="px-3 py-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-2.5 py-2 animate-pulse">
                <div className="w-7 h-7 rounded-full bg-[oklch(1_0_0_/_0.06)]" />
                {!collapsed && <div className="h-3 w-20 rounded bg-[oklch(1_0_0_/_0.06)]" />}
              </div>
            ))}
          </div>
        ) : (
          <>
            {liveChannels.map((channel) => (
              <SidebarEntry
                key={channel.name}
                channel={channel}
                collapsed={collapsed}
                active={pathname === ensNameToPath(channel.name)}
                onClick={() => router.push(ensNameToPath(channel.name))}
              />
            ))}

            {offlineChannels.length > 0 && (
              <>
                {!collapsed && liveChannels.length > 0 && (
                  <div className="mx-3 my-2 border-t border-[oklch(1_0_0_/_0.06)]" />
                )}
                {!collapsed && (
                  <div className="px-3 pt-1 pb-1">
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/30">
                      Offline
                    </span>
                  </div>
                )}
                {offlineChannels.map((channel) => (
                  <SidebarEntry
                    key={channel.name}
                    channel={channel}
                    collapsed={collapsed}
                    active={pathname === ensNameToPath(channel.name)}
                    onClick={() => router.push(ensNameToPath(channel.name))}
                  />
                ))}
              </>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
