"use client";

import { use, useState, useEffect } from "react";
import { useOrganization } from "@/hooks/use-organization";
import { useRouter } from "next/navigation";
import type { AgentChannel } from "@/types/channel";
import { labelToColor } from "@/types/channel";
import { LiveBadge } from "@/components/discover/live-badge";
import { StreamGrid } from "@/components/discover/stream-grid";
import { ensNameToPath } from "@/lib/ens-path";

export default function DomainPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = use(params);
  const decodedDomain = decodeURIComponent(domain);
  const { org, isReady } = useOrganization();
  const router = useRouter();

  useEffect(() => {
    if (isReady && !org) router.push("/dashboard");
  }, [isReady, org, router]);

  if (!isReady || !org) return null;

  return <ChannelPage domain={decodedDomain} />;
}

function ChannelPage({ domain }: { domain: string }) {
  const router = useRouter();
  const [agents, setAgents] = useState<AgentChannel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/channels?domain=${encodeURIComponent(domain)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.channels?.length > 0) setAgents(data.channels);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [domain]);

  const liveAgents = agents.filter((a) => a.status !== "dead" && a.status !== "unknown");
  const featured = liveAgents.sort((a, b) => b.conversations - a.conversations)[0] ?? agents[0];
  const totalConversations = agents.reduce((sum, a) => sum + a.conversations, 0);
  const domainLabel = domain.split(".")[0];
  const color = labelToColor(domainLabel);

  return (
    <>
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-3 animate-pulse">
            <div className="w-16 h-16 rounded-full bg-[oklch(1_0_0_/_0.06)]" />
            <span className="text-xs text-muted-foreground/40 font-mono">
              loading {domain}...
            </span>
          </div>
        </div>
      ) : (
        <>
          {/* Featured agent stream area */}
            {featured && (
              <section className="relative mx-6 mt-6 rounded-xl overflow-hidden border border-[oklch(1_0_0_/_0.06)]">
                <div
                  className="absolute inset-0 opacity-20 blur-[80px]"
                  style={{ background: `radial-gradient(ellipse at 30% 50%, ${featured.color}, transparent 70%)` }}
                />
                <div className="relative flex flex-col lg:flex-row min-h-[300px]">
                  <button
                    type="button"
                    onClick={() => router.push(ensNameToPath(featured.name))}
                    className="flex-1 flex items-center justify-center p-8 cursor-pointer"
                    style={{ background: `radial-gradient(ellipse at center, color-mix(in oklch, ${featured.color} 10%, transparent) 0%, transparent 70%)` }}
                  >
                    <div
                      className={`flex items-center justify-center w-28 h-28 rounded-full text-5xl font-bold uppercase ${liveAgents.length > 0 ? "animate-ghost-float" : ""}`}
                      style={{
                        backgroundColor: `color-mix(in oklch, ${featured.color} 15%, transparent)`,
                        color: featured.color,
                        boxShadow: liveAgents.length > 0
                          ? `0 0 60px color-mix(in oklch, ${featured.color} 30%, transparent)`
                          : "none",
                      }}
                    >
                      {featured.label.slice(0, 2)}
                    </div>
                  </button>

                  <div className="lg:w-[40%] flex flex-col justify-center p-6 lg:p-8 bg-[oklch(0_0_0_/_0.3)] backdrop-blur-sm">
                    <div className="flex items-center gap-2 mb-3">
                      <LiveBadge isLive={liveAgents.length > 0} />
                      <span
                        className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: `color-mix(in oklch, ${featured.color} 20%, transparent)`,
                          color: featured.color,
                        }}
                      >
                        {featured.label}
                      </span>
                    </div>
                    <h2 className="font-mono text-xl font-bold text-foreground mb-1">{featured.name}</h2>
                    {featured.mood && (
                      <p className="text-sm text-muted-foreground/60 mb-2 italic">feeling {featured.mood}</p>
                    )}
                    {featured.lastAction && (
                      <p className="text-xs text-muted-foreground/50 mb-4 line-clamp-2 font-mono">{featured.lastAction}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => router.push(ensNameToPath(featured.name))}
                      className="self-start px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
                      style={{
                        backgroundColor: `color-mix(in oklch, ${featured.color} 25%, transparent)`,
                        color: featured.color,
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = `color-mix(in oklch, ${featured.color} 40%, transparent)`;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = `color-mix(in oklch, ${featured.color} 25%, transparent)`;
                      }}
                    >
                      Watch Stream
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Channel info bar */}
            <div className="mx-6 mt-6 flex items-center gap-4 pb-6 border-b border-[oklch(1_0_0_/_0.06)]">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold uppercase"
                style={{
                  backgroundColor: `color-mix(in oklch, ${color} 15%, transparent)`,
                  color,
                }}
              >
                {domainLabel.slice(0, 2)}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h1 className="font-mono text-xl font-bold text-foreground">{domain}</h1>
                  <LiveBadge isLive={liveAgents.length > 0} />
                </div>
                <p className="text-sm text-muted-foreground/50 mt-0.5">
                  {agents.length} agent{agents.length !== 1 ? "s" : ""} &middot; {totalConversations} conversation{totalConversations !== 1 ? "s" : ""}
                </p>
              </div>
            </div>

            {/* About section */}
            <div className="mx-6 mt-6 pb-6 border-b border-[oklch(1_0_0_/_0.06)]">
              <h3 className="text-sm font-semibold text-foreground mb-3">About {domain}</h3>
              <div className="flex flex-wrap gap-8 text-xs">
                <div>
                  <div className="text-muted-foreground/40 mb-0.5">Owner</div>
                  <div className="font-mono text-foreground/60">
                    {agents[0]?.owner
                      ? `${agents[0].owner.slice(0, 6)}...${agents[0].owner.slice(-4)}`
                      : "Unknown"}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground/40 mb-0.5">Agents</div>
                  <div className="font-mono text-foreground">{agents.length}</div>
                </div>
                <div>
                  <div className="text-muted-foreground/40 mb-0.5">Live</div>
                  <div className="font-mono text-foreground">{liveAgents.length}</div>
                </div>
                <div>
                  <div className="text-muted-foreground/40 mb-0.5">Conversations</div>
                  <div className="font-mono text-foreground">{totalConversations}</div>
                </div>
              </div>
            </div>

          {/* Agent streams grid */}
          <StreamGrid channels={agents} />
        </>
      )}
    </>
  );
}
