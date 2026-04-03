import { NextRequest } from "next/server";
import { registerEmployee, getParentResolver } from "@/lib/ens/subdomain";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const {
    parentDomain,
    label,
    address,
    role,
    type,
    payStructure,
    payRate,
    payCurrency,
    jurisdiction,
    startDate,
    contractHash,
  } = body;

  if (!parentDomain || !label || !address) {
    return Response.json(
      { error: "parentDomain, label, and address are required" },
      { status: 400 }
    );
  }

  try {
    const resolver = await getParentResolver(parentDomain);
    if (!resolver) {
      return Response.json(
        { error: "Could not find resolver for parent domain" },
        { status: 400 }
      );
    }

    const result = await registerEmployee(
      parentDomain,
      label,
      {
        address,
        role: role || "contributor",
        type: type || "contractor",
        payStructure: payStructure || "monthly",
        payRate: payRate || 0,
        payCurrency: payCurrency || "USDC",
        jurisdiction: jurisdiction || "US",
        status: "active",
        startDate: startDate || new Date().toISOString().split("T")[0],
        contractHash,
      },
      resolver
    );

    return Response.json(result, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Registration failed" },
      { status: 500 }
    );
  }
}
