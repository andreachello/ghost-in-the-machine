"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useOrganization } from "@/hooks/use-organization";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { org } = useOrganization();

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Minimal top bar */}
      <header className="h-14 flex items-center justify-between px-6 border-b border-[oklch(1_0_0_/_0.06)]">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-semibold text-foreground/80">
            agentic payroll
          </span>
          {org && (
            <>
              <span className="text-muted-foreground/20">/</span>
              <span className="font-mono text-sm text-muted-foreground/60">
                {org.domain}
              </span>
            </>
          )}
        </div>
        <ConnectButton />
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
