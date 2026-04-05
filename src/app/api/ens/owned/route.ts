import { NextRequest } from "next/server";
import { namehash, isAddress } from "viem";
import { publicClient } from "@/lib/ens/client";
import {
  NAME_WRAPPER,
  MAINNET_NAME_WRAPPER,
  BASE_REGISTRAR,
  nameWrapperAbi,
} from "@/lib/ens/constants";

export interface OwnedDomain {
  name: string;
  node: `0x${string}`;
  isWrapped: boolean;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get("address");

  if (!address || !isAddress(address)) {
    return Response.json(
      { error: "Valid address parameter required" },
      { status: 400 },
    );
  }

  try {
    const domains = await getOwnedDomains(address as `0x${string}`);
    return Response.json({ domains });
  } catch (error) {
    console.error("Failed to fetch owned domains:", error);
    return Response.json(
      { error: "Failed to fetch owned domains" },
      { status: 500 },
    );
  }
}

async function getOwnedDomains(
  address: `0x${string}`,
): Promise<OwnedDomain[]> {
  // Try Alchemy NFT API first
  const rpcUrl = process.env.NEXT_PUBLIC_MAINNET_RPC_URL || "";
  if (rpcUrl.includes("alchemy.com")) {
    return getDomainsFromAlchemy(address, rpcUrl);
  }

  // Fallback to ENS subgraph
  return getDomainsFromSubgraph(address);
}

async function checkIsWrapped(name: string): Promise<boolean> {
  const node = namehash(name);
  try {
    // Check who owns this node in the ENS Registry
    // If the Name Wrapper contract owns it, the name is wrapped
    const registryOwner = await publicClient.readContract({
      address: "0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e",
      abi: [
        {
          type: "function",
          name: "owner",
          inputs: [{ name: "node", type: "bytes32" }],
          outputs: [{ name: "", type: "address" }],
          stateMutability: "view",
        },
      ] as const,
      functionName: "owner",
      args: [node as `0x${string}`],
    });

    // If the Registry owner is the Name Wrapper, the name is wrapped
    const isWrapped =
      (registryOwner as string).toLowerCase() === NAME_WRAPPER.toLowerCase() ||
      (registryOwner as string).toLowerCase() === MAINNET_NAME_WRAPPER.toLowerCase();

    console.log(`[checkIsWrapped] ${name}: registryOwner=${registryOwner}, NAME_WRAPPER=${NAME_WRAPPER}, isWrapped=${isWrapped}`);
    return isWrapped;
  } catch (err) {
    console.error(`[checkIsWrapped] ${name} failed:`, err);
    return false;
  }
}

async function getDomainsFromAlchemy(
  address: `0x${string}`,
  rpcUrl: string,
): Promise<OwnedDomain[]> {
  const alchemyBase = rpcUrl.replace("/v2/", "/nft/v3/");
  const seen = new Set<string>();
  const domains: OwnedDomain[] = [];

  // Query Name Wrapper tokens (wrapped names) — check both mainnet and configured wrapper
  const wrapperAddresses = new Set([NAME_WRAPPER, MAINNET_NAME_WRAPPER]);
  for (const wrapper of wrapperAddresses) {
    const wrappedUrl = `${alchemyBase}/getNFTsForOwner?owner=${address}&contractAddresses[]=${wrapper}&withMetadata=true&pageSize=100`;
    const wrappedRes = await fetch(wrappedUrl);

    if (wrappedRes.ok) {
      const data = await wrappedRes.json();
      const nfts = data?.ownedNfts;
      if (Array.isArray(nfts)) {
        for (const nft of nfts) {
          const name: string = nft?.name || "";
          if (!name || seen.has(name)) continue;
          const parts = name.split(".");
          if (parts.length !== 2 || parts[1] !== "eth") continue;

          seen.add(name);
          domains.push({
            name,
            node: namehash(name) as `0x${string}`,
            isWrapped: true,
          });
        }
      }
    }
  }

  // Query BaseRegistrar tokens (potentially unwrapped names)
  const unwrappedUrl = `${alchemyBase}/getNFTsForOwner?owner=${address}&contractAddresses[]=${BASE_REGISTRAR}&withMetadata=true&pageSize=100`;
  const unwrappedRes = await fetch(unwrappedUrl);

  if (unwrappedRes.ok) {
    const data = await unwrappedRes.json();
    const nfts = data?.ownedNfts;
    if (Array.isArray(nfts)) {
      for (const nft of nfts) {
        const name: string = nft?.name || "";
        if (!name || seen.has(name)) continue;
        const parts = name.split(".");
        if (parts.length !== 2 || parts[1] !== "eth") continue;

        seen.add(name);
        // Verify on-chain whether this name is actually wrapped
        const isWrapped = await checkIsWrapped(name);
        domains.push({
          name,
          node: namehash(name) as `0x${string}`,
          isWrapped,
        });
      }
    }
  }

  return domains;
}

async function getDomainsFromSubgraph(
  address: `0x${string}`,
): Promise<OwnedDomain[]> {
  const apiKey = process.env.GRAPH_API_KEY;
  if (!apiKey) return [];

  const url = `https://gateway.thegraph.com/api/${apiKey}/subgraphs/id/5XqPmWe6gjyrJtFn9cLy237i4cWw2j9HcUJEXsP5qGtH`;
  const addrLower = address.toLowerCase();

  const query = `{
    domains(where: {
      or: [
        { registrant: "${addrLower}", parent_: { name: "eth" } },
        { wrappedOwner_: { owner: "${addrLower}" }, parent_: { name: "eth" } }
      ]
    }, first: 100) {
      name
      wrappedDomain { id }
    }
  }`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });

  if (!res.ok) return [];
  const data = await res.json();
  const results = data?.data?.domains;
  if (!Array.isArray(results)) return [];

  return results
    .filter((d: { name: string | null }) => d.name)
    .map((d: { name: string; wrappedDomain: { id: string } | null }) => ({
      name: d.name,
      node: namehash(d.name) as `0x${string}`,
      isWrapped: !!d.wrappedDomain,
    }));
}
