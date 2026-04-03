"use client";

import { use } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useEmployees, usePayments, useSendSignal } from "@/hooks/use-store-data";
import { useDecisions } from "@/hooks/use-store-data";
import { ArrowLeft, Zap } from "lucide-react";
import Link from "next/link";

export default function EmployeeDetailPage({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}) {
  const { subdomain: rawSubdomain } = use(params);
  const subdomain = decodeURIComponent(rawSubdomain);
  const { data: employees = [] } = useEmployees();
  const { data: payments = [] } = usePayments();
  const { data: decisions = [] } = useDecisions();
  const sendSignal = useSendSignal();

  const employee = employees.find((e) => e.subdomain === subdomain);
  const empPayments = payments.filter((p) => p.employeeSubdomain === subdomain);
  const empDecisions = decisions.filter(
    (d) => d.employeeSubdomain === subdomain
  );

  if (!employee) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/employees"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Link>
        <p className="text-muted-foreground">Employee not found: {subdomain}</p>
      </div>
    );
  }

  const handleTriggerSignal = (type: string) => {
    sendSignal.mutate({
      targetSubdomain: subdomain,
      type,
      data:
        type === "work_completion"
          ? {
              kind: "work_completion",
              description: "Manual trigger from dashboard",
              hoursLogged: employee.payStructure === "hourly" ? 8 : undefined,
            }
          : type === "time_based"
            ? {
                kind: "time_based",
                period: "monthly",
                periodStart: new Date(
                  Date.now() - 30 * 24 * 60 * 60 * 1000
                )
                  .toISOString()
                  .split("T")[0],
                periodEnd: new Date().toISOString().split("T")[0],
              }
            : { kind: "human", action: "manual_pay", actor: "dashboard" },
    });
  };

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/employees"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4 mr-1" /> Back to Employees
      </Link>

      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold font-mono">{employee.subdomain}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {employee.role} &middot; {employee.type} &middot;{" "}
            {employee.jurisdiction}
          </p>
        </div>
        <Badge
          className={
            employee.status === "active"
              ? "bg-green-500/10 text-green-500"
              : "bg-gray-500/10 text-gray-400"
          }
        >
          {employee.status}
        </Badge>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Pay Rate</p>
            <p className="text-2xl font-bold font-mono mt-1">
              ${employee.payRate}
            </p>
            <p className="text-xs text-muted-foreground">
              {employee.payStructure} &middot; {employee.payCurrency}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Paid</p>
            <p className="text-2xl font-bold font-mono mt-1">
              ${employee.totalPaid.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">
              Since {employee.startDate}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Last Payment</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {employee.lastPaymentAmount
                ? `$${employee.lastPaymentAmount}`
                : "None"}
            </p>
            <p className="text-xs text-muted-foreground">
              {employee.lastPaymentDate || "No payments yet"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Signal triggers */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Trigger Signal</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleTriggerSignal("work_completion")}
            disabled={sendSignal.isPending}
          >
            <Zap className="h-3 w-3 mr-1" /> Work Completion
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleTriggerSignal("time_based")}
            disabled={sendSignal.isPending}
          >
            <Zap className="h-3 w-3 mr-1" /> Monthly Pay
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleTriggerSignal("human")}
            disabled={sendSignal.isPending}
          >
            <Zap className="h-3 w-3 mr-1" /> Manual Pay
          </Button>
        </CardContent>
      </Card>

      {/* Wallet info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">ENS Record</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-y-3 text-sm">
            <div className="text-muted-foreground">Wallet Address</div>
            <div className="font-mono text-xs">{employee.address}</div>
            <div className="text-muted-foreground">Start Date</div>
            <div>{employee.startDate}</div>
            {employee.contractHash && (
              <>
                <div className="text-muted-foreground">Contract Hash</div>
                <div className="font-mono text-xs">
                  {employee.contractHash}
                </div>
              </>
            )}
            {employee.lastPaymentHash && (
              <>
                <div className="text-muted-foreground">Last Tx Hash</div>
                <div className="font-mono text-xs">
                  {employee.lastPaymentHash}
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Decision history */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Agent Decision History ({empDecisions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {empDecisions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No decisions yet.</p>
          ) : (
            <div className="space-y-3">
              {empDecisions.map((d) => (
                <div
                  key={d.id}
                  className="flex items-start justify-between p-3 rounded-md bg-accent/30"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          d.action === "pay"
                            ? "default"
                            : d.action === "reject"
                              ? "destructive"
                              : "secondary"
                        }
                        className="text-xs"
                      >
                        {d.action.toUpperCase()}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {d.escalationLevel.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-sm mt-1">{d.reason}</p>
                    {d.anomalies.length > 0 && (
                      <p className="text-xs text-yellow-500 mt-1">
                        Anomalies: {d.anomalies.join(", ")}
                      </p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0 ml-4">
                    <p className="font-mono text-sm font-bold">${d.amount}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(d.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
