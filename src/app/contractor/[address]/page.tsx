"use client";

import { use } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useEmployees, usePayments } from "@/hooks/use-store-data";

export default function ContractorPage({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  const { address } = use(params);
  const { data: employees = [] } = useEmployees();
  const { data: payments = [] } = usePayments();

  // Find all subdomains where this address is the recipient
  const myEmployments = employees.filter(
    (e) => e.address.toLowerCase() === address.toLowerCase()
  );

  const myPayments = payments
    .filter(
      (p) => p.recipientAddress.toLowerCase() === address.toLowerCase()
    )
    .sort((a, b) => b.createdAt - a.createdAt);

  const totalEarned = myPayments
    .filter((p) => p.status === "executed")
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">
          Contractor Dashboard
        </h2>
        <p className="text-muted-foreground text-sm font-mono">{address}</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Active Engagements</p>
            <p className="text-2xl font-bold mt-1">
              {myEmployments.filter((e) => e.status === "active").length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Earned</p>
            <p className="text-2xl font-bold font-mono mt-1">
              ${totalEarned.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Payments Received</p>
            <p className="text-2xl font-bold mt-1">
              {myPayments.filter((p) => p.status === "executed").length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Engagements */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Engagements</CardTitle>
        </CardHeader>
        <CardContent>
          {myEmployments.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No engagements found for this address.
            </p>
          ) : (
            <div className="space-y-3">
              {myEmployments.map((emp) => (
                <div
                  key={emp.subdomain}
                  className="flex items-center justify-between p-3 rounded-md border border-border"
                >
                  <div>
                    <p className="font-mono font-medium">{emp.subdomain}</p>
                    <p className="text-sm text-muted-foreground">
                      {emp.role} &middot; {emp.type} &middot; Since{" "}
                      {emp.startDate}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold">
                      ${emp.payRate}/{emp.payStructure === "hourly" ? "hr" : "mo"}
                    </p>
                    <Badge
                      className={
                        emp.status === "active"
                          ? "bg-green-500/10 text-green-500"
                          : "bg-gray-500/10 text-gray-400"
                      }
                    >
                      {emp.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payment History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>From</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tx</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {myPayments.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center text-muted-foreground py-8"
                  >
                    No payments yet.
                  </TableCell>
                </TableRow>
              ) : (
                myPayments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-sm">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {p.employeeSubdomain}
                    </TableCell>
                    <TableCell className="font-mono font-medium">
                      ${p.amount}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          p.status === "executed" ? "default" : "secondary"
                        }
                        className="text-xs"
                      >
                        {p.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {p.txHash && p.txHash !== "0x0" ? (
                        <a
                          href={`https://sepolia.etherscan.io/tx/${p.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-xs text-primary hover:underline"
                        >
                          {p.txHash.slice(0, 10)}...
                        </a>
                      ) : (
                        "--"
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
