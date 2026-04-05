"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import type { AgentChannel } from "@/types/channel";

const DEFAULT_DOMAIN = process.env.NEXT_PUBLIC_PARENT_DOMAIN || "wysdom.eth";

interface ChannelsContextValue {
  domain: string;
  channels: AgentChannel[];
  loading: boolean;
  setDomain: (domain: string) => void;
  refresh: () => void;
}

const ChannelsContext = createContext<ChannelsContextValue>({
  domain: DEFAULT_DOMAIN,
  channels: [],
  loading: true,
  setDomain: () => {},
  refresh: () => {},
});

export function ChannelsProvider({ children }: { children: ReactNode }) {
  const [activeDomain, setActiveDomain] = useState(DEFAULT_DOMAIN);
  const [channels, setChannels] = useState<AgentChannel[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchChannels = useCallback((d: string) => {
    setLoading(true);
    fetch(`/api/channels?domain=${encodeURIComponent(d)}`)
      .then((r) => r.json())
      .then((data) => {
        setChannels(data.channels?.length > 0 ? data.channels : []);
      })
      .catch(() => setChannels([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchChannels(activeDomain);
  }, [activeDomain, fetchChannels]);

  const refresh = useCallback(() => {
    // Fetch immediately, then retry a few times to catch newly indexed subdomains
    fetchChannels(activeDomain);
    const retries = [3000, 8000, 15000];
    retries.forEach((delay) => {
      setTimeout(() => fetchChannels(activeDomain), delay);
    });
  }, [activeDomain, fetchChannels]);

  const switchDomain = useCallback((d: string) => {
    setActiveDomain(d);
  }, []);

  return (
    <ChannelsContext value={{ domain: activeDomain, channels, loading, setDomain: switchDomain, refresh }}>
      {children}
    </ChannelsContext>
  );
}

export function useChannels() {
  return useContext(ChannelsContext);
}
