"use client";

import { useEffect } from "react";
import { useOrganization } from "@/hooks/use-organization";
import { useRouter } from "next/navigation";

export default function GhostIndexPage() {
  const { org, isReady } = useOrganization();
  const router = useRouter();

  useEffect(() => {
    if (!isReady) return;
    if (!org) {
      router.push("/dashboard");
    } else {
      router.replace(`/${org.domain.replace(/\.eth$/, "")}/ghost`);
    }
  }, [isReady, org, router]);

  return null;
}
