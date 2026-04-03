"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useApprovals, useApprovePayment } from "@/hooks/use-store-data";
import { useAccount } from "wagmi";
import { ShieldCheck, AlertTriangle, Usb } from "lucide-react";

export default function ApprovalsPage() {
  const { data: approvals = [] } = useApprovals();
  const approveMutation = useApprovePayment();
  const { address } = useAccount();

  const handleApprove = async (decisionId: string) => {
    await approveMutation.mutateAsync({
      decisionId,
      approverAddress: address,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Approvals</h2>
        <p className="text-muted-foreground text-sm">
          Payments requiring human authorization
        </p>
      </div>

      {approvals.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ShieldCheck className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">
              No pending approvals. All payments within automatic thresholds.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {approvals.map(({ decision, payment, employee }) => (
            <Card key={decision.id} className="border-yellow-500/30">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge
                        variant={
                          decision.escalationLevel === "escalate_and_suspend"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {decision.escalationLevel === "escalate_and_suspend"
                          ? "LEDGER REQUIRED"
                          : "CFO APPROVAL"}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(decision.timestamp).toLocaleString()}
                      </span>
                    </div>

                    <h3 className="text-lg font-mono font-bold">
                      {decision.employeeSubdomain}
                    </h3>

                    {employee && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {employee.role} &middot; {employee.type} &middot;{" "}
                        {employee.jurisdiction} &middot; Normal rate: $
                        {employee.payRate}/{employee.payStructure}
                      </p>
                    )}

                    <Separator className="my-3" />

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Amount</p>
                        <p className="text-xl font-bold font-mono">
                          ${decision.amount.toLocaleString()} USDC
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Reason</p>
                        <p>{decision.reason}</p>
                      </div>
                    </div>

                    {decision.anomalies.length > 0 && (
                      <div className="mt-3 p-3 rounded-md bg-yellow-500/5 border border-yellow-500/20">
                        <div className="flex items-center gap-2 mb-1">
                          <AlertTriangle className="h-4 w-4 text-yellow-500" />
                          <span className="text-sm font-medium text-yellow-500">
                            Anomalies Detected
                          </span>
                        </div>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          {decision.anomalies.map((a, i) => (
                            <li key={i}>- {a}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {payment && (
                      <div className="mt-3 text-xs text-muted-foreground">
                        <span>Recipient: </span>
                        <span className="font-mono">
                          {payment.recipientAddress}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 ml-6">
                    {decision.escalationLevel === "escalate_and_suspend" ? (
                      <Button
                        onClick={() => handleApprove(decision.id)}
                        disabled={approveMutation.isPending}
                        className="gap-2"
                      >
                        <Usb className="h-4 w-4" />
                        Sign with Ledger
                      </Button>
                    ) : (
                      <Button
                        onClick={() => handleApprove(decision.id)}
                        disabled={approveMutation.isPending}
                      >
                        Approve & Execute
                      </Button>
                    )}
                    <Button variant="outline" size="sm">
                      Reject
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
