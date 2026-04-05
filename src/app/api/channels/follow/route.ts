import { NextRequest } from "next/server";
import { isAddress } from "viem";
import { publicClient } from "@/lib/ens/client";
import { setTextRecord } from "@/lib/ens/writer";
import { getTextRecord } from "@/lib/ens/reader";

const FOLLOWERS_KEY = "channel.followers";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const domain = searchParams.get("domain");

  if (!domain) {
    return Response.json(
      { error: "domain parameter required" },
      { status: 400 },
    );
  }

  try {
    const raw = await getTextRecord(domain, FOLLOWERS_KEY);
    const followers = raw ? raw.split(",").filter(Boolean) : [];
    return Response.json({ domain, followers, count: followers.length });
  } catch (error) {
    console.error("Failed to read followers:", error);
    return Response.json({ domain, followers: [], count: 0 });
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { domain, followerAddress, action } = body;

  if (!domain || !followerAddress) {
    return Response.json(
      { error: "domain and followerAddress required" },
      { status: 400 },
    );
  }

  if (!isAddress(followerAddress)) {
    return Response.json(
      { error: "Invalid follower address" },
      { status: 400 },
    );
  }

  if (action !== "follow" && action !== "unfollow") {
    return Response.json(
      { error: 'action must be "follow" or "unfollow"' },
      { status: 400 },
    );
  }

  try {
    // Read current followers
    const raw = await getTextRecord(domain, FOLLOWERS_KEY);
    const followers = raw ? raw.split(",").filter(Boolean) : [];
    const normalizedAddress = followerAddress.toLowerCase();

    if (action === "follow") {
      if (!followers.some((f: string) => f.toLowerCase() === normalizedAddress)) {
        followers.push(followerAddress);
      }
    } else {
      const idx = followers.findIndex(
        (f: string) => f.toLowerCase() === normalizedAddress,
      );
      if (idx !== -1) {
        followers.splice(idx, 1);
      }
    }

    // Write updated followers via agent wallet
    const updated = followers.join(",");
    await setTextRecord(domain, FOLLOWERS_KEY, updated);

    return Response.json({
      domain,
      followers,
      count: followers.length,
      action,
    });
  } catch (error) {
    console.error("Failed to update followers:", error);
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to update followers",
      },
      { status: 500 },
    );
  }
}
