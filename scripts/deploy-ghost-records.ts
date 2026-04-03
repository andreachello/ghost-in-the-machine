/**
 * Deploy GhostRecords contract to Sepolia.
 *
 * Usage:
 *   npx tsx scripts/deploy-ghost-records.ts
 *
 * Required env vars:
 *   AGENT_PRIVATE_KEY — deployer private key (with Sepolia ETH)
 *   NEXT_PUBLIC_SEPOLIA_RPC_URL — Sepolia RPC endpoint
 *
 * After deploying, add the contract address to .env.local:
 *   GHOST_RECORDS_ADDRESS=0x...
 *   NEXT_PUBLIC_GHOST_RECORDS_ADDRESS=0x...
 */

import { createPublicClient, createWalletClient, http } from "viem";
import { sepolia } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import * as fs from "fs";
import * as path from "path";

// Load .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      process.env[match[1].trim()] = match[2].trim();
    }
  }
}

const privateKey = process.env.AGENT_PRIVATE_KEY;
const rpcUrl = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL || "https://rpc.sepolia.org";

if (!privateKey) {
  console.error("AGENT_PRIVATE_KEY not set in .env.local");
  process.exit(1);
}

const account = privateKeyToAccount(privateKey as `0x${string}`);

const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(rpcUrl),
});

const walletClient = createWalletClient({
  account,
  chain: sepolia,
  transport: http(rpcUrl),
});

// GhostRecords bytecode — compile with solc or paste compiled bytecode here
// For now, we'll use a simple approach: read the compiled artifact
// You can compile with: npx solc --bin --abi contracts/GhostRecords.sol

// Minimal bytecode placeholder — replace with actual compiled bytecode
// To compile: npx solc --optimize --bin contracts/GhostRecords.sol -o contracts/out/
const BYTECODE_PATH = path.resolve(process.cwd(), "contracts/out/GhostRecords.bin");

async function deploy() {
  console.log(`Deployer: ${account.address}`);

  const balance = await publicClient.getBalance({ address: account.address });
  console.log(`Balance: ${Number(balance) / 1e18} ETH`);

  if (balance === 0n) {
    console.error("No Sepolia ETH! Get some from https://sepoliafaucet.com");
    process.exit(1);
  }

  let bytecode: `0x${string}`;

  if (fs.existsSync(BYTECODE_PATH)) {
    bytecode = `0x${fs.readFileSync(BYTECODE_PATH, "utf-8").trim()}` as `0x${string}`;
  } else {
    console.log("No compiled bytecode found. Compiling with solc...");
    const { execSync } = await import("child_process");
    try {
      execSync("npx solc --optimize --bin contracts/GhostRecords.sol -o contracts/out/ --overwrite", {
        stdio: "inherit",
      });
      bytecode = `0x${fs.readFileSync(BYTECODE_PATH, "utf-8").trim()}` as `0x${string}`;
    } catch {
      console.error("Failed to compile. Install solc: npm install -g solc");
      console.error("Or compile manually and place bytecode at contracts/out/GhostRecords.bin");
      process.exit(1);
    }
  }

  console.log("Deploying GhostRecords...");

  const hash = await walletClient.deployContract({
    abi: [{ type: "constructor", inputs: [], stateMutability: "nonpayable" }],
    bytecode,
  });

  console.log(`Tx: ${hash}`);
  console.log("Waiting for confirmation...");

  const receipt = await publicClient.waitForTransactionReceipt({ hash });

  console.log(`\nDeployed at: ${receipt.contractAddress}`);
  console.log(`\nAdd to .env.local:`);
  console.log(`GHOST_RECORDS_ADDRESS=${receipt.contractAddress}`);
  console.log(`NEXT_PUBLIC_GHOST_RECORDS_ADDRESS=${receipt.contractAddress}`);

  // Register the ghost name so the agent can write to it
  if (receipt.contractAddress) {
    console.log("\nRegistering ghost name...");
    const { GHOST_RECORDS_ABI } = await import("../src/lib/contracts/ghost-records");

    // We'll register a generic name — the actual ghost.{domain} name gets registered via the API
    console.log("Done! Use the /api/ghost/register endpoint to register specific ghost names.");
  }
}

deploy().catch(console.error);
