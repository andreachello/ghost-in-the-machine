import { NextRequest } from "next/server";
import { getSubdomains } from "@/lib/ens/subdomains";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const domain = searchParams.get("domain");

  if (!domain) {
    return Response.json(
      { error: "domain parameter required" },
      { status: 400 }
    );
  }

  const subdomains = await getSubdomains(domain);
  return Response.json({ domain, subdomains });
}
