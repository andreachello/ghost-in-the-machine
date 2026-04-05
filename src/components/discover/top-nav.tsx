"use client";

import Link from "next/link";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/auth-context";

export function TopNav() {
  const { isConnected, primaryEns, ownedDomains } = useAuth();

  return (
    <nav className="shrink-0 h-14 flex items-center justify-between px-4 border-b border-[oklch(1_0_0_/_0.06)] bg-[oklch(0.11_0_0)] shadow-[0_1px_3px_oklch(0_0_0_/_0.3)]">
      {/* Left: Logo + links */}
      <div className="flex items-center gap-6">
        <Link href="/" className="font-mono text-base font-bold tracking-tight text-foreground hover:text-foreground/80 transition-colors">
          GM
        </Link>
        <div className="hidden sm:flex items-center gap-4">
          <span className="text-sm font-medium text-foreground border-b-2 border-[oklch(0.7_0.15_270)] pb-0.5">
            Browse
          </span>
          <span className="text-sm text-muted-foreground/40 cursor-not-allowed">
            Following
          </span>
        </div>
      </div>

      {/* Center: Search */}
      <div className="hidden md:flex items-center max-w-xs w-full mx-4">
        <div className="relative w-full">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/40" />
          <Input
            placeholder="Search agents..."
            className="pl-8 h-8 text-xs bg-[oklch(1_0_0_/_0.04)] border-[oklch(1_0_0_/_0.08)] focus:border-[oklch(0.7_0.15_270_/_0.5)]"
          />
        </div>
      </div>

      {/* Right: Identity + Wallet */}
      <div className="shrink-0 flex items-center gap-3">
        {isConnected && primaryEns && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-foreground/70">
              {primaryEns}
            </span>
            {ownedDomains.length > 0 && (
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[oklch(0.7_0.15_270_/_0.15)] text-[oklch(0.7_0.15_270)]">
                {ownedDomains.length} domain{ownedDomains.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        )}
        <ConnectButton />
      </div>
    </nav>
  );
}
