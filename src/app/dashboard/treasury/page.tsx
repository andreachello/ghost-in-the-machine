"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEmployees, usePayments } from "@/hooks/use-store-data";
import { Landmark, ArrowUpRight, Coins } from "lucide-react";

export default function TreasuryPage() {
  const queryClient = useQueryClient();
  const [mintAmount, setMintAmount] = useState("100000");

  const { data: balanceData } = useQuery({
    queryKey: ["treasury-balance"],
    queryFn: async () => {
      const res = await fetch("/api/treasury/balance");
      if (!res.ok) return { balance: 0 };
      return res.json();
    },
    refetchInterval: 10000,
  });

  const { data: employees = [] } = useEmployees();
  const { data: payments = [] } = usePayments();

  const mintMutation = useMutation({
    mutationFn: async (amount: number) => {
      const res = await fetch("/api/treasury/balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });
      if (!res.ok) throw new Error("Mint failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["treasury-balance"] });
    },
  });

  const monthlyObligation = employees
    .filter((e) => e.status === "active")
    .reduce((sum, e) => sum + e.payRate, 0);

  const totalPaidOut = payments
    .filter((p) => p.status === "executed")
    .reduce((sum, p) => sum + p.amount, 0);

  const balance = balanceData?.balance ?? 0;
  const monthsRunway = monthlyObligation > 0 ? balance / monthlyObligation : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Treasury</h2>
        <p className="text-muted-foreground text-sm">
          Monitor and manage the payroll treasury
        </p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">USDC Balance</p>
            <p className="text-2xl font-bold font-mono mt-1">
              ${balance.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Monthly Obligations</p>
            <p className="text-2xl font-bold font-mono mt-1">
              ${monthlyObligation.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Runway</p>
            <p className="text-2xl font-bold mt-1">
              {monthsRunway.toFixed(1)}{" "}
              <span className="text-sm text-muted-foreground font-normal">
                months
              </span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Paid Out</p>
            <p className="text-2xl font-bold font-mono mt-1">
              ${totalPaidOut.toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Mint test USDC */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Coins className="h-4 w-4" />
            Mint Test USDC
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-3">
            Mint mock USDC to the treasury wallet for testing. Only works on
            Sepolia.
          </p>
          <div className="flex gap-3">
            <Input
              type="number"
              value={mintAmount}
              onChange={(e) => setMintAmount(e.target.value)}
              placeholder="Amount"
              className="w-48"
            />
            <Button
              onClick={() => mintMutation.mutate(Number(mintAmount))}
              disabled={mintMutation.isPending}
            >
              {mintMutation.isPending ? "Minting..." : "Mint USDC"}
            </Button>
          </div>
          {mintMutation.isSuccess && (
            <p className="text-sm text-green-500 mt-2">
              Minted ${Number(mintAmount).toLocaleString()} USDC successfully
            </p>
          )}
          {mintMutation.isError && (
            <p className="text-sm text-red-500 mt-2">
              Mint failed. Make sure contracts are deployed and AGENT_PRIVATE_KEY
              is configured.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Treasury address */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Treasury Info</CardTitle>
        </CardHeader>
        <CardContent className="text-sm">
          <div className="grid grid-cols-2 gap-y-2">
            <div className="text-muted-foreground">Network</div>
            <div>Sepolia Testnet</div>
            <div className="text-muted-foreground">USDC Contract</div>
            <div className="font-mono text-xs">
              {process.env.NEXT_PUBLIC_MOCK_USDC_ADDRESS || "Not deployed"}
            </div>
            <div className="text-muted-foreground">Payroll Contract</div>
            <div className="font-mono text-xs">
              {process.env.NEXT_PUBLIC_PAYROLL_BATCH_ADDRESS || "Not deployed"}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
