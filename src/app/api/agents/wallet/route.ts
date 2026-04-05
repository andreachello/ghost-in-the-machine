import { NextRequest } from "next/server";
import { isAddress } from "viem";
import {
  generateAgentWallet,
  unlockAgent,
  getAgentAddress,
  isUnlocked,
  listUnlockedAgents,
  cacheAgentKey,
} from "@/lib/agent-keys/manager";
import { deriveEncryptionKey } from "@/lib/agent-keys/crypto";
import { getAgent, updateAgent } from "@/lib/agent-ens/store";
import { syncToENS, isENSEnabled } from "@/lib/agent-ens/ens-sync";
import { stateToENSRecords } from "@/lib/agent-ens/memory";

/**
 * GET /api/agents/wallet?subdomain=...
 * Returns the agent's wallet address if unlocked.
 */
export async function GET(request: NextRequest) {
  const subdomain = request.nextUrl.searchParams.get("subdomain");

  if (!subdomain) {
    // List all unlocked agents
    const agents = listUnlockedAgents();
    return Response.json({ agents });
  }

  if (!isUnlocked(subdomain)) {
    return Response.json(
      { error: "Agent not unlocked. Owner must sign to unlock keys." },
      { status: 403 },
    );
  }

  return Response.json({
    subdomain,
    address: getAgentAddress(subdomain),
    unlocked: true,
  });
}

/**
 * POST /api/agents/wallet
 * Two actions:
 * - { action: "generate", subdomain, signature } → generate new wallet
 * - { action: "unlock", subdomain, encryptedKey, signature } → decrypt + cache
 * - { action: "commit-ens", subdomain } → trigger ENS sync (agent must be unlocked)
 */
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { action, subdomain, signature, encryptedKey } = body;

  if (!subdomain) {
    return Response.json(
      { error: "subdomain required" },
      { status: 400 },
    );
  }

  // commit-ens can work without signature if agent is already unlocked
  if (action !== "commit-ens" && !signature) {
    return Response.json(
      { error: "signature required" },
      { status: 400 },
    );
  }

  const encryptionKey = signature ? deriveEncryptionKey(signature as `0x${string}`) : null;

  if (action === "generate") {
    const wallet = generateAgentWallet(encryptionKey!);

    // Cache immediately so the agent can start operating
    unlockAgent(subdomain, wallet.encryptedKey, encryptionKey!);

    // Save wallet data into agent's in-memory state so ens-sync picks it up
    const agent = getAgent(subdomain);
    if (agent) {
      updateAgent(subdomain, {
        identity: {
          ...agent.identity,
          address: wallet.address,
          encryptedKey: wallet.encryptedKey,
        },
      });
    }

    return Response.json({
      subdomain,
      address: wallet.address,
      encryptedKey: wallet.encryptedKey,
    });
  }

  if (action === "unlock") {
    if (!encryptedKey) {
      return Response.json(
        { error: "encryptedKey required for unlock" },
        { status: 400 },
      );
    }

    try {
      const address = unlockAgent(subdomain, encryptedKey, encryptionKey!);
      return Response.json({
        subdomain,
        address,
        unlocked: true,
      });
    } catch (error) {
      return Response.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Failed to unlock agent keys",
        },
        { status: 400 },
      );
    }
  }

  // commit-ens: trigger ENS sync for wallet + encryptedKey once the agent has gas
  if (action === "commit-ens") {
    if (!isUnlocked(subdomain)) {
      // Try to re-unlock if we have encryptedKey + signature
      if (body.encryptedKey && signature) {
        try {
          unlockAgent(subdomain, body.encryptedKey, encryptionKey!);
        } catch {
          return Response.json(
            { error: "Agent not unlocked and could not re-unlock" },
            { status: 403 },
          );
        }
      } else {
        return Response.json(
          { error: "Agent not unlocked. Send encryptedKey + signature to re-unlock." },
          { status: 403 },
        );
      }
    }

    const agent = getAgent(subdomain);
    if (!agent) {
      return Response.json({ error: "Agent not found" }, { status: 404 });
    }

    if (!isENSEnabled()) {
      return Response.json({ error: "ENS not enabled" }, { status: 400 });
    }

    try {
      const result = await syncToENS(subdomain, agent);
      return Response.json({
        subdomain,
        written: result.written,
        errors: result.errors,
      });
    } catch (err) {
      return Response.json(
        { error: err instanceof Error ? err.message : "ENS sync failed" },
        { status: 500 },
      );
    }
  }

  return Response.json({ error: "Invalid action" }, { status: 400 });
}
