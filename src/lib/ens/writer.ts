import { namehash, encodeFunctionData } from "viem";
import { publicClient, getAgentWalletClient } from "./client";
import { FIELD_TO_ENS_KEY } from "./schema";
import type { Employee } from "@/types/employee";

// ENS Public Resolver ABI for setText
const resolverAbi = [
  {
    type: "function",
    name: "setText",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "key", type: "string" },
      { name: "value", type: "string" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "text",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "key", type: "string" },
    ],
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
  },
] as const;

/**
 * Get the resolver address for an ENS name
 */
async function getResolver(name: string): Promise<`0x${string}` | null> {
  try {
    const resolver = await publicClient.getEnsResolver({ name });
    return resolver ?? null;
  } catch {
    return null;
  }
}

/**
 * Set a single text record on an ENS name
 */
export async function setTextRecord(
  name: string,
  key: string,
  value: string
): Promise<`0x${string}`> {
  const resolver = await getResolver(name);
  if (!resolver) {
    throw new Error(`No resolver found for ${name}`);
  }

  const node = namehash(name);
  const walletClient = getAgentWalletClient();

  const hash = await walletClient.writeContract({
    address: resolver,
    abi: resolverAbi,
    functionName: "setText",
    args: [node, key, value],
  });

  return hash;
}

/**
 * Set multiple text records on an ENS name
 */
export async function setTextRecords(
  name: string,
  records: Record<string, string>
): Promise<`0x${string}`[]> {
  const hashes: `0x${string}`[] = [];
  for (const [key, value] of Object.entries(records)) {
    const hash = await setTextRecord(name, key, value);
    hashes.push(hash);
  }
  return hashes;
}

/**
 * Update payment records on an employee's ENS subdomain after a payment
 */
export async function updatePaymentRecords(
  subdomain: string,
  txHash: string,
  amount: number,
  previousTotal: number
): Promise<void> {
  const now = new Date().toISOString().split("T")[0];
  const newTotal = previousTotal + amount;

  await setTextRecords(subdomain, {
    "payment.last_hash": txHash,
    "payment.last_date": now,
    "payment.last_amount": amount.toString(),
    "payment.total_paid": newTotal.toString(),
  });
}

/**
 * Set employee status on their ENS subdomain
 */
export async function setEmployeeStatus(
  subdomain: string,
  status: Employee["status"]
): Promise<`0x${string}`> {
  return setTextRecord(subdomain, "status", status);
}
