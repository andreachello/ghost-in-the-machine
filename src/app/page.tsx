"use client";

import { useState, useMemo } from "react";
import { useChannels } from "@/contexts/channels-context";
import { FeaturedStream } from "@/components/discover/featured-stream";
import { CategoryRow, type StatusFilter } from "@/components/discover/category-row";
import { StreamGrid } from "@/components/discover/stream-grid";

export default function Home() {
  const { domain, channels, loading } = useChannels();
  const [filter, setFilter] = useState<StatusFilter>("all");

  const filteredChannels = useMemo(
    () =>
      filter === "all"
        ? channels
        : channels.filter((c) => c.status === filter),
    [filter, channels],
  );

  const featured = useMemo(() => {
    const live = channels.filter((c) => c.status !== "dead" && c.status !== "unknown");
    return live.sort((a, b) => b.conversations - a.conversations)[0] ?? channels[0];
  }, [channels]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3 animate-pulse">
          <div className="w-16 h-16 rounded-full bg-[oklch(1_0_0_/_0.06)]" />
          <span className="text-xs text-muted-foreground/40 font-mono">
            discovering agents on {domain}...
          </span>
        </div>
      </div>
    );
  }

  return (
    <>
      {featured && <FeaturedStream channel={featured} />}
      <CategoryRow selected={filter} onSelect={setFilter} channels={channels} />
      <StreamGrid channels={filteredChannels} />
    </>
  );
}
