"use client";

import Link from "next/link";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useOrganization } from "@/hooks/use-organization";
import { useAuth } from "@/contexts/auth-context";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { org } = useOrganization();
  const { isConnected } = useAuth();

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-6">
        <div className="text-center space-y-2">
          <h1 className="text-xl font-mono font-semibold text-foreground">
            Connect your wallet
          </h1>
          <p className="text-sm text-muted-foreground/60">
            Connect a wallet to access the dashboard.
          </p>
        </div>
        <ConnectButton />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Minimal top bar */}
      <header className="h-14 flex items-center justify-between px-6 border-b border-[oklch(1_0_0_/_0.06)]">
        <div className="flex items-center gap-3">
          <Link href="/" className="font-mono text-sm font-bold tracking-tight text-foreground/80 hover:text-foreground transition-colors">
            GM
          </Link>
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
