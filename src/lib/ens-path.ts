/**
 * Convert an ENS name to a URL path.
 *   "wysdom.eth"        → "/wysdom"
 *   "twyla.wysdom.eth"  → "/wysdom/twyla"
 */
export function ensNameToPath(name: string): string {
  const parts = name.split(".");
  // Strip TLD (e.g. "eth")
  const withoutTld = parts.slice(0, -1);
  if (withoutTld.length <= 1) {
    return `/${withoutTld[0]}`;
  }
  // subdomain: ["twyla", "wysdom"] → /wysdom/twyla
  const label = withoutTld[0];
  const domain = withoutTld.slice(1).join(".");
  return `/${domain}/${label}`;
}

/**
 * Convert URL params back to an ENS name.
 *   ("wysdom", undefined) → "wysdom.eth"
 *   ("wysdom", "twyla")   → "twyla.wysdom.eth"
 */
export function pathToEnsName(domain: string, subdomain?: string): string {
  if (!subdomain) return `${domain}.eth`;
  return `${subdomain}.${domain}.eth`;
}
