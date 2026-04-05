import { namehash, labelhash } from "viem";
import { publicClient, getAgentWalletClient, getAgentAccount } from "./client";
import { setTextRecords } from "./writer";
import { ENS_KEYS } from "@/types/ens";
import type { Employee } from "@/types/employee";
import {
  ENS_REGISTRY,
  NAME_WRAPPER,
  PUBLIC_RESOLVER,
  MAINNET_PUBLIC_RESOLVER,
  SEPOLIA_PUBLIC_RESOLVER,
  registryAbi,
  nameWrapperAbi,
} from "./constants";

export { PUBLIC_RESOLVER, MAINNET_PUBLIC_RESOLVER, SEPOLIA_PUBLIC_RESOLVER };

/**
 * Register a subdomain via the Name Wrapper (for wrapped names).
 * Requires the agent key for parentDomain to be unlocked.
 */
export async function registerWrappedSubdomain(
  parentDomain: string,
  label: string,
  resolverAddress: `0x${string}`
): Promise<`0x${string}`> {
  const parentNode = namehash(parentDomain);
  const account = getAgentAccount(parentDomain);
  const walletClient = getAgentWalletClient(parentDomain);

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
  const walletClient = getAgentWalletClient(name);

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
  const walletClient = getAgentWalletClient(name);

  const hash = await walletClient.writeContract({
    address: ENS_REGISTRY,
    abi: registryAbi,
    functionName: "setResolver",
    args: [node, resolverAddress],
  });

  return hash;
}

/**
 * Register a new employee subdomain under the parent domain.
 * Requires agent key for parentDomain to be unlocked.
 */
export async function registerSubdomain(
  parentDomain: string,
  label: string,
  resolverAddress: `0x${string}`
): Promise<`0x${string}`> {
  const parentNode = namehash(parentDomain);
  const labelHash = labelhash(label);
  const account = getAgentAccount(parentDomain);
  const walletClient = getAgentWalletClient(parentDomain);

  const hash = await walletClient.writeContract({
    address: ENS_REGISTRY,
    abi: registryAbi,
    functionName: "setSubnodeRecord",
    args: [parentNode, labelHash, account.address, resolverAddress, BigInt(0)],
  });

  return hash;
}

/**
 * Register a new employee: create subdomain + set all initial text records.
 */
export async function registerEmployee(
  parentDomain: string,
  label: string,
  employee: Omit<Employee, "subdomain" | "totalPaid">,
  resolverAddress: `0x${string}`
): Promise<{ subdomain: string; txHash: `0x${string}` }> {
  const subdomain = `${label}.${parentDomain}`;

  const txHash = await registerSubdomain(
    parentDomain,
    label,
    resolverAddress
  );

  await publicClient.waitForTransactionReceipt({ hash: txHash });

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
