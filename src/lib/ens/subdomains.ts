import { publicClient } from "./client";

interface SubdomainResult {
  name: string;
  label: string;
  owner: string;
}

// ENS Name Wrapper contract (mainnet)
const NAME_WRAPPER = "0xD4416b13d2b3a9aBae7AcD5D6C2BbDBE25686401";

/**
 * Fetch all subdomains under a parent ENS name.
 * Tries ENS subgraph first (most reliable for any domain), then Alchemy NFT fallback.
 */
export async function getSubdomains(
  parentName: string
): Promise<SubdomainResult[]> {
  // Try subgraph first — it queries by parent node, works for all domains
  const subgraphResults = await getSubdomainsFromSubgraph(parentName);
  if (subgraphResults.length > 0) return subgraphResults;

  // Fallback to Alchemy NFT API (queries by owner address)
  try {
    const ownerAddress = await publicClient.getEnsAddress({ name: parentName });
    if (!ownerAddress) return [];

    const rpcUrl = process.env.NEXT_PUBLIC_MAINNET_RPC_URL || "";
    if (!rpcUrl.includes("alchemy.com")) return [];

    const alchemyBase = rpcUrl.replace("/v2/", "/nft/v3/");
    const url = `${alchemyBase}/getNFTsForOwner?owner=${ownerAddress}&contractAddresses[]=${NAME_WRAPPER}&withMetadata=true&pageSize=100`;

    const res = await fetch(url);
    if (!res.ok) return [];

    const data = await res.json();
    const nfts = data?.ownedNfts;
    if (!Array.isArray(nfts)) return [];

    const results: SubdomainResult[] = [];
    for (const nft of nfts) {
      const name: string = nft?.name || "";
      if (!name) continue;
      if (!name.endsWith(`.${parentName}`)) continue;
      const label = name.slice(0, name.length - parentName.length - 1);
      if (label.includes(".")) continue;

      results.push({
        name,
        label,
        owner: ownerAddress,
      });
    }

    return results;
  } catch (err) {
    console.error("Failed to fetch subdomains:", err);
    return [];
  }
}

/**
 * Fallback: ENS subgraph (requires GRAPH_API_KEY env var).
 */
async function getSubdomainsFromSubgraph(
  parentName: string
): Promise<SubdomainResult[]> {
  const { namehash } = await import("viem/ens");
  const node = namehash(parentName);

  // Try paid subgraph first, then free endpoint
  const apiKey = process.env.GRAPH_API_KEY;
  const urls = [
    apiKey
      ? `https://gateway.thegraph.com/api/${apiKey}/subgraphs/id/5XqPmWe6gjyrJtFn9cLy237i4cWw2j9HcUJEXsP5qGtH`
      : null,
    "https://api.thegraph.com/subgraphs/name/ensdomains/ens",
    "https://api.studio.thegraph.com/query/49574/enssepolia/version/latest",
  ].filter(Boolean) as string[];

  const query = `{
    domain(id: "${node}") {
      subdomains(first: 100, orderBy: createdAt, orderDirection: asc) {
        name
        labelName
        owner { id }
      }
    }
  }`;

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) continue;
      const data = await res.json();
      const subdomains = data?.data?.domain?.subdomains;
      if (!Array.isArray(subdomains) || subdomains.length === 0) continue;

      return subdomains
        .filter((s: { labelName: string | null }) => s.labelName)
        .map((s: { name: string; labelName: string; owner: { id: string } }) => ({
          name: s.name,
          label: s.labelName,
          owner: s.owner?.id || "",
        }));
    } catch {
      continue;
    }
  }

  return [];
}
