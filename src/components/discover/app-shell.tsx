"use client";

import { useState, useEffect } from "react";
import { TopNav } from "./top-nav";
import { AgentSidebar } from "./agent-sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  // Avoid hydration mismatch — sidebar uses client-only data
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="h-screen flex flex-col overflow-hidden">
        <TopNav />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 animate-pulse">
            <div className="w-16 h-16 rounded-full bg-[oklch(1_0_0_/_0.06)]" />
            <span className="text-xs text-muted-foreground/40 font-mono">loading...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <TopNav />
      <div className="flex-1 flex overflow-hidden">
        <AgentSidebar />
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
