"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Home() {
  const { isConnected } = useAccount();
  const router = useRouter();

  useEffect(() => {
    if (isConnected) {
      router.push("/dashboard");
    }
  }, [isConnected, router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <div className="text-center space-y-8 animate-fade-in-up">
        <div>
          <h1 className="font-mono text-3xl font-bold tracking-tight text-foreground">
            agentic payroll
          </h1>
          <p className="text-sm text-muted-foreground/50 mt-2">
            autonomous payments via ENS
          </p>
        </div>
        <ConnectButton />
      </div>
    </div>
  );
}
