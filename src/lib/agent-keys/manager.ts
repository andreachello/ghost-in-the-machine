import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { encryptPrivateKey, decryptPrivateKey } from "./crypto";

interface CachedAgent {
  address: `0x${string}`;
  privateKey: `0x${string}`;
}

// In-memory cache of decrypted agent keys — keyed by subdomain
const agentCache = new Map<string, CachedAgent>();

/**
 * Generate a new random wallet for an agent.
 * Returns the address and the encrypted key (for storing in ENS).
 */
export function generateAgentWallet(encryptionKey: Buffer): {
  address: `0x${string}`;
  privateKey: `0x${string}`;
  encryptedKey: string;
} {
  const privateKey = generatePrivateKey();
  const account = privateKeyToAccount(privateKey);
  const encryptedKey = encryptPrivateKey(privateKey, encryptionKey);

  return {
    address: account.address,
    privateKey,
    encryptedKey,
  };
}

/**
 * Cache a decrypted agent key in memory for autonomous operations.
 */
export function cacheAgentKey(
  subdomain: string,
  privateKey: `0x${string}`,
): void {
  const account = privateKeyToAccount(privateKey);
  agentCache.set(subdomain.toLowerCase(), {
    address: account.address,
    privateKey,
  });
}

/**
 * Unlock an agent by decrypting its encrypted key from ENS.
 */
export function unlockAgent(
  subdomain: string,
  encryptedKey: string,
  encryptionKey: Buffer,
): `0x${string}` {
  const privateKey = decryptPrivateKey(
    encryptedKey,
    encryptionKey,
  ) as `0x${string}`;
  cacheAgentKey(subdomain, privateKey);
  const account = privateKeyToAccount(privateKey);
  return account.address;
}

/**
 * Get the cached private key for an agent. Throws if not unlocked.
 */
export function getAgentKey(subdomain: string): `0x${string}` {
  const cached = agentCache.get(subdomain.toLowerCase());
  if (!cached) {
    throw new Error(
      `Agent keys not unlocked for ${subdomain}. Owner must connect wallet and sign to unlock.`,
    );
  }
  return cached.privateKey;
}

/**
 * Get the cached address for an agent. Throws if not unlocked.
 */
export function getAgentAddress(subdomain: string): `0x${string}` {
  const cached = agentCache.get(subdomain.toLowerCase());
  if (!cached) {
    throw new Error(`Agent not unlocked: ${subdomain}`);
  }
  return cached.address;
}

/**
 * Check if an agent's keys are cached (unlocked).
 */
export function isUnlocked(subdomain: string): boolean {
  return agentCache.has(subdomain.toLowerCase());
}

/**
 * List all currently unlocked agents.
 */
export function listUnlockedAgents(): { subdomain: string; address: `0x${string}` }[] {
  return Array.from(agentCache.entries()).map(([subdomain, cached]) => ({
    subdomain,
    address: cached.address,
  }));
}

/**
 * Clear all cached keys (e.g., on owner disconnect).
 */
export function clearCache(): void {
  agentCache.clear();
}
