import { NextRequest } from "next/server";
import { setTextRecords } from "@/lib/ens/writer";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { subdomain, records } = body;

  if (!subdomain || !records || typeof records !== "object") {
    return Response.json(
      { error: "subdomain and records required" },
      { status: 400 }
    );
  }

  try {
    const hashes = await setTextRecords(subdomain, records);
    return Response.json({ success: true, hashes });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Write failed" },
      { status: 500 }
    );
  }
}
