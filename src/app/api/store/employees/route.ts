import { NextRequest } from "next/server";
import { store } from "@/lib/agent/store";
import type { Employee } from "@/types/employee";

export async function GET() {
  return Response.json(store.getEmployees());
}

// Add employee to local store (for demo/hackathon — bypasses ENS registration)
export async function POST(request: NextRequest) {
  const body = await request.json();
  const {
    parentDomain = "acme.eth",
    label,
    address,
    role = "contributor",
    type = "contractor",
    payStructure = "monthly",
    payRate = 0,
    payCurrency = "USDC",
    jurisdiction = "US",
    startDate,
  } = body;

  if (!label || !address) {
    return Response.json(
      { error: "label and address required" },
      { status: 400 }
    );
  }

  const employee: Employee = {
    subdomain: `${label}.${parentDomain}`,
    address: address as `0x${string}`,
    role,
    type,
    payStructure,
    payRate: Number(payRate),
    payCurrency,
    jurisdiction,
    status: "active",
    startDate: startDate || new Date().toISOString().split("T")[0],
    totalPaid: 0,
  };

  store.addEmployee(employee);
  return Response.json(employee, { status: 201 });
}
