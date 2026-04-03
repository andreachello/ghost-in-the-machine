"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useEmployees, useRegisterEmployee } from "@/hooks/use-store-data";
import { UserPlus } from "lucide-react";
import Link from "next/link";

const statusColors: Record<string, string> = {
  active: "bg-green-500/10 text-green-500",
  inactive: "bg-gray-500/10 text-gray-400",
  suspended: "bg-yellow-500/10 text-yellow-500",
  churned: "bg-red-500/10 text-red-400",
};

export default function EmployeesPage() {
  const { data: employees = [] } = useEmployees();
  const registerMutation = useRegisterEmployee();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    label: "",
    address: "",
    role: "",
    type: "contractor",
    payStructure: "monthly",
    payRate: "",
    jurisdiction: "US",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await registerMutation.mutateAsync({
      parentDomain: "acme.eth",
      label: form.label,
      address: form.address,
      role: form.role,
      type: form.type,
      payStructure: form.payStructure,
      payRate: Number(form.payRate),
      payCurrency: "USDC",
      jurisdiction: form.jurisdiction,
      startDate: new Date().toISOString().split("T")[0],
    });
    setOpen(false);
    setForm({
      label: "",
      address: "",
      role: "",
      type: "contractor",
      payStructure: "monthly",
      payRate: "",
      jurisdiction: "US",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Employees</h2>
          <p className="text-muted-foreground text-sm">
            Manage your workforce via ENS subdomains
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-xs hover:bg-primary/90 transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            Add Employee
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Register New Employee</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">ENS Label</label>
                  <Input
                    placeholder="alice"
                    value={form.label}
                    onChange={(e) =>
                      setForm({ ...form, label: e.target.value })
                    }
                    required
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {form.label || "name"}.acme.eth
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Wallet Address</label>
                  <Input
                    placeholder="0x..."
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Role</label>
                  <Input
                    placeholder="engineer"
                    value={form.role}
                    onChange={(e) =>
                      setForm({ ...form, role: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Type</label>
                  <select
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                    value={form.type}
                    onChange={(e) =>
                      setForm({ ...form, type: e.target.value })
                    }
                  >
                    <option value="contractor">Contractor</option>
                    <option value="employee">Employee</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-sm font-medium">Pay Structure</label>
                  <select
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                    value={form.payStructure}
                    onChange={(e) =>
                      setForm({ ...form, payStructure: e.target.value })
                    }
                  >
                    <option value="monthly">Monthly</option>
                    <option value="hourly">Hourly</option>
                    <option value="milestone">Milestone</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">Rate (USDC)</label>
                  <Input
                    type="number"
                    placeholder="5000"
                    value={form.payRate}
                    onChange={(e) =>
                      setForm({ ...form, payRate: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Jurisdiction</label>
                  <Input
                    placeholder="US"
                    maxLength={2}
                    value={form.jurisdiction}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        jurisdiction: e.target.value.toUpperCase(),
                      })
                    }
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={registerMutation.isPending}
              >
                {registerMutation.isPending
                  ? "Registering..."
                  : "Register Employee"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subdomain</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Pay</TableHead>
                <TableHead>Jurisdiction</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total Paid</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center text-muted-foreground py-8"
                  >
                    No employees registered. Click &quot;Add Employee&quot; to
                    get started.
                  </TableCell>
                </TableRow>
              ) : (
                employees.map((emp) => (
                  <TableRow key={emp.subdomain}>
                    <TableCell>
                      <Link
                        href={`/dashboard/employees/${encodeURIComponent(emp.subdomain)}`}
                        className="font-mono text-sm text-primary hover:underline"
                      >
                        {emp.subdomain}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm">{emp.role}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs capitalize">
                        {emp.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      ${emp.payRate}
                      <span className="text-muted-foreground">
                        /{emp.payStructure === "hourly" ? "hr" : emp.payStructure === "monthly" ? "mo" : "ms"}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{emp.jurisdiction}</TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[emp.status] || ""}`}
                      >
                        {emp.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      ${emp.totalPaid.toLocaleString()}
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
