import { NextRequest } from "next/server";
import { getEmployeeRecord, getCompanyConfig } from "@/lib/ens/reader";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const domain = searchParams.get("domain");
  const type = searchParams.get("type") || "employee";

  if (!domain) {
    return Response.json({ error: "domain parameter required" }, { status: 400 });
  }

  if (type === "company") {
    const config = await getCompanyConfig(domain);
    if (!config) {
      return Response.json({ error: "Company config not found" }, { status: 404 });
    }
    return Response.json(config);
  }

  const employee = await getEmployeeRecord(domain);
  if (!employee) {
    return Response.json({ error: "Employee not found" }, { status: 404 });
  }
  return Response.json(employee);
}
