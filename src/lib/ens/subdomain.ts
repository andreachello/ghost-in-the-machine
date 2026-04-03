import { namehash, labelhash, encodeFunctionData } from "viem";
import { publicClient, getAgentWalletClient, getAgentAccount } from "./client";
import { setTextRecords } from "./writer";
import { ENS_KEYS } from "@/types/ens";
import type { Employee } from "@/types/employee";

// ENS Registry ABI for subdomain operations
const registryAbi = [
  {
    type: "function",
    name: "setSubnodeRecord",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "label", type: "bytes32" },
      { name: "owner", type: "address" },
      { name: "resolver", type: "address" },
      { name: "ttl", type: "uint64" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "setResolver",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "resolver", type: "address" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "owner",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "resolver",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
  },
] as const;

// Sepolia ENS Registry address
const ENS_REGISTRY = "0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e" as const;

// Public Resolvers
export const MAINNET_PUBLIC_RESOLVER = "0x231b0Ee14048e9dCcD1d247744d114a4EB5E8E63" as const;
export const SEPOLIA_PUBLIC_RESOLVER = "0x8FADE66B79cC9f707aB26799354482EB93a5B7dD" as const;

const isMainnet = process.env.NEXT_PUBLIC_ENS_CHAIN !== "sepolia";
export const PUBLIC_RESOLVER = isMainnet ? MAINNET_PUBLIC_RESOLVER : SEPOLIA_PUBLIC_RESOLVER;

// Sepolia Name Wrapper
const NAME_WRAPPER = "0x6ED25Fe4C8BCEEB7d884419261E20Fb5ABDE8E61" as const;

const nameWrapperAbi = [
  {
    type: "function",
    name: "setSubnodeRecord",
    inputs: [
      { name: "parentNode", type: "bytes32" },
      { name: "label", type: "string" },
      { name: "owner", type: "address" },
      { name: "resolver", type: "address" },
      { name: "ttl", type: "uint64" },
      { name: "fuses", type: "uint32" },
      { name: "expiry", type: "uint64" },
    ],
    outputs: [{ name: "node", type: "bytes32" }],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "setResolver",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "resolver", type: "address" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "ownerOf",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
  },
] as const;

/**
 * Register a subdomain via the Name Wrapper (for wrapped names)
 */
export async function registerWrappedSubdomain(
  parentDomain: string,
  label: string,
  resolverAddress: `0x${string}`
): Promise<`0x${string}`> {
  const parentNode = namehash(parentDomain);
  const account = getAgentAccount();
  const walletClient = getAgentWalletClient();

  const hash = await walletClient.writeContract({
    address: NAME_WRAPPER,
    abi: nameWrapperAbi,
    functionName: "setSubnodeRecord",
    args: [parentNode, label, account.address, resolverAddress, BigInt(0), 0, BigInt(0)],
  });

  return hash;
}

/**
 * Set resolver via the Name Wrapper (for wrapped names)
 */
export async function setWrappedResolver(
  name: string,
  resolverAddress: `0x${string}`
): Promise<`0x${string}`> {
  const node = namehash(name);
  const walletClient = getAgentWalletClient();

  const hash = await walletClient.writeContract({
    address: NAME_WRAPPER,
    abi: nameWrapperAbi,
    functionName: "setResolver",
    args: [node, resolverAddress],
  });

  return hash;
}

/**
 * Set the resolver for an ENS name
 */
export async function setResolver(
  name: string,
  resolverAddress: `0x${string}`
): Promise<`0x${string}`> {
  const node = namehash(name);
  const walletClient = getAgentWalletClient();

  const hash = await walletClient.writeContract({
    address: ENS_REGISTRY,
    abi: registryAbi,
    functionName: "setResolver",
    args: [node, resolverAddress],
  });

  return hash;
}

/**
 * Register a new employee subdomain under the parent domain
 * e.g., registerSubdomain("acme.eth", "alice", resolverAddr)
 */
export async function registerSubdomain(
  parentDomain: string,
  label: string,
  resolverAddress: `0x${string}`
): Promise<`0x${string}`> {
  const parentNode = namehash(parentDomain);
  const labelHash = labelhash(label);
  const account = getAgentAccount();
  const walletClient = getAgentWalletClient();

  const hash = await walletClient.writeContract({
    address: ENS_REGISTRY,
    abi: registryAbi,
    functionName: "setSubnodeRecord",
    args: [parentNode, labelHash, account.address, resolverAddress, BigInt(0)],
  });

  return hash;
}

/**
 * Register a new employee: create subdomain + set all initial text records
 */
export async function registerEmployee(
  parentDomain: string,
  label: string,
  employee: Omit<Employee, "subdomain" | "totalPaid">,
  resolverAddress: `0x${string}`
): Promise<{ subdomain: string; txHash: `0x${string}` }> {
  const subdomain = `${label}.${parentDomain}`;

  // Register the subdomain
  const txHash = await registerSubdomain(
    parentDomain,
    label,
    resolverAddress
  );

  // Wait for registration to confirm
  await publicClient.waitForTransactionReceipt({ hash: txHash });

  // Set all text records
  const records: Record<string, string> = {
    [ENS_KEYS.ADDRESS]: employee.address,
    [ENS_KEYS.ROLE]: employee.role,
    [ENS_KEYS.TYPE]: employee.type,
    [ENS_KEYS.PAY_STRUCTURE]: employee.payStructure,
    [ENS_KEYS.PAY_RATE]: employee.payRate.toString(),
    [ENS_KEYS.PAY_CURRENCY]: employee.payCurrency,
    [ENS_KEYS.JURISDICTION]: employee.jurisdiction,
    [ENS_KEYS.STATUS]: employee.status,
    [ENS_KEYS.START_DATE]: employee.startDate,
    [ENS_KEYS.PAYMENT_TOTAL_PAID]: "0",
  };

  if (employee.contractHash) {
    records[ENS_KEYS.CONTRACT_HASH] = employee.contractHash;
  }

  await setTextRecords(subdomain, records);

  return { subdomain, txHash };
}

/**
 * Get the resolver address for the parent domain
 */
export async function getParentResolver(
  parentDomain: string
): Promise<`0x${string}` | null> {
  try {
    const node = namehash(parentDomain);
    const resolver = await publicClient.readContract({
      address: ENS_REGISTRY,
      abi: registryAbi,
      functionName: "resolver",
      args: [node],
    });
    return resolver as `0x${string}`;
  } catch {
    return null;
  }
}
