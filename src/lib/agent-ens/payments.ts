import type { NanoPayment } from "@/types/agent-ens";
import { getAgent, updateAgent, recordPayment } from "./store";

// ─── Send nanopayment between agents ─────────────────────────

export function sendNanoPayment(
  fromSubdomain: string,
  toSubdomain: string,
  amount: number,
  purpose: string,
): { success: boolean; error?: string; payment?: NanoPayment } {
  const from = getAgent(fromSubdomain);
  const to = getAgent(toSubdomain);

  if (!from) return { success: false, error: `Agent ${fromSubdomain} not found` };
  if (!to) return { success: false, error: `Agent ${toSubdomain} not found` };
  if (from.identity.status === "dead") return { success: false, error: `Agent ${fromSubdomain} is dead` };
  if (from.ledger.balance < amount) return { success: false, error: `Insufficient balance: ${from.ledger.balance} < ${amount}` };

  // Deduct from sender
  updateAgent(fromSubdomain, {
    ledger: {
      ...from.ledger,
      balance: from.ledger.balance - amount,
      spent: from.ledger.spent + amount,
      lastTx: `Paid ${amount}c to ${toSubdomain}: ${purpose}`,
    },
  });

  // Credit receiver
  updateAgent(toSubdomain, {
    ledger: {
      ...to.ledger,
      balance: to.ledger.balance + amount,
      earned: to.ledger.earned + amount,
      lastTx: `Received ${amount}c from ${fromSubdomain}: ${purpose}`,
    },
  });

  const payment: NanoPayment = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    from: fromSubdomain,
    to: toSubdomain,
    amount,
    purpose,
    timestamp: Date.now(),
  };

  recordPayment(payment);
  return { success: true, payment };
}

// ─── Tip an agent (from external user) ───────────────────────

export function tipAgent(
  subdomain: string,
  amount: number,
  senderAddress: string,
): { success: boolean; newBalance?: number; error?: string } {
  const agent = getAgent(subdomain);
  if (!agent) return { success: false, error: "Agent not found" };
  if (agent.identity.status === "dead") return { success: false, error: "Agent is dead" };

  const newBalance = agent.ledger.balance + amount;

  updateAgent(subdomain, {
    ledger: {
      ...agent.ledger,
      balance: newBalance,
      earned: agent.ledger.earned + amount,
      lastTx: `Tip received: ${amount} from ${senderAddress.slice(0, 6)}...${senderAddress.slice(-4)}`,
    },
    identity: {
      ...agent.identity,
      status: agent.identity.status === "critical" && newBalance > 150 ? "alive" : agent.identity.status,
    },
  });

  const payment: NanoPayment = {
    id: `tip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    from: senderAddress,
    to: subdomain,
    amount,
    purpose: "tip",
    timestamp: Date.now(),
  };

  recordPayment(payment);
  return { success: true, newBalance };
}
