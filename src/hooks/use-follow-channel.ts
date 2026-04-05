"use client";

import { useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";

interface FollowersData {
  domain: string;
  followers: string[];
  count: number;
}

export function useFollowChannel(domain: string) {
  const { address, isConnected } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<FollowersData>({
    queryKey: ["channel-followers", domain],
    queryFn: async () => {
      const res = await fetch(
        `/api/channels/follow?domain=${encodeURIComponent(domain)}`,
      );
      if (!res.ok) return { domain, followers: [], count: 0 };
      return res.json();
    },
    enabled: !!domain,
    staleTime: 30_000, // 30s cache
  });

  const mutation = useMutation({
    mutationFn: async (action: "follow" | "unfollow") => {
      const res = await fetch("/api/channels/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain,
          followerAddress: address,
          action,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to update follow");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["channel-followers", domain],
      });
    },
  });

  const isFollowing =
    !!address &&
    !!data?.followers.some(
      (f) => f.toLowerCase() === address.toLowerCase(),
    );

  const follow = useCallback(() => {
    if (!isConnected || !address) return;
    mutation.mutate("follow");
  }, [isConnected, address, mutation]);

  const unfollow = useCallback(() => {
    if (!isConnected || !address) return;
    mutation.mutate("unfollow");
  }, [isConnected, address, mutation]);

  const toggle = useCallback(() => {
    if (isFollowing) {
      unfollow();
    } else {
      follow();
    }
  }, [isFollowing, follow, unfollow]);

  return {
    followers: data?.followers ?? [],
    followerCount: data?.count ?? 0,
    isFollowing,
    isLoading,
    isMutating: mutation.isPending,
    follow,
    unfollow,
    toggle,
  };
}
