import type { AgentState, NanoPayment, AgentMessage } from "@/types/agent-ens";

// In-memory store that mirrors ENS state for fast reads during demo.
// In production, this would read/write directly to ENS text records.

interface Store {
  agents: Map<string, AgentState>;
  payments: NanoPayment[];
  messages: Map<string, AgentMessage[]>; // keyed by agent subdomain
}

const store: Store = {
  agents: new Map(),
  payments: [],
  messages: new Map(),
};

// ─── Agent CRUD ──────────────────────────────────────────────

export function getAgent(subdomain: string): AgentState | undefined {
  return store.agents.get(subdomain);
}

export function setAgent(subdomain: string, state: AgentState): void {
  store.agents.set(subdomain, state);
}

export function updateAgent(subdomain: string, updates: Partial<AgentState>): AgentState | undefined {
  const current = store.agents.get(subdomain);
  if (!current) return undefined;

  const updated: AgentState = {
    ...current,
    ...updates,
    identity: { ...current.identity, ...(updates.identity || {}) },
    memory: { ...current.memory, ...(updates.memory || {}) },
    ledger: { ...current.ledger, ...(updates.ledger || {}) },
    task: updates.task !== undefined ? updates.task : current.task,
  };

  store.agents.set(subdomain, updated);
  return updated;
}

export function getAllAgents(): AgentState[] {
  return Array.from(store.agents.values());
}

export function removeAgent(subdomain: string): void {
  store.agents.delete(subdomain);
}

// ─── Payments ────────────────────────────────────────────────

export function recordPayment(payment: NanoPayment): void {
  store.payments.push(payment);
}

export function getPayments(): NanoPayment[] {
  return [...store.payments].sort((a, b) => b.timestamp - a.timestamp);
}

export function getPaymentsForAgent(subdomain: string): NanoPayment[] {
  return store.payments
    .filter((p) => p.from === subdomain || p.to === subdomain)
    .sort((a, b) => b.timestamp - a.timestamp);
}

// ─── Messages ────────────────────────────────────────────────

export function addMessage(subdomain: string, message: AgentMessage): void {
  const existing = store.messages.get(subdomain) || [];
  existing.push(message);
  // Keep last 100 messages
  if (existing.length > 100) existing.splice(0, existing.length - 100);
  store.messages.set(subdomain, existing);
}

export function getMessages(subdomain: string): AgentMessage[] {
  return store.messages.get(subdomain) || [];
}

// ─── Utilities ───────────────────────────────────────────────

export function drainLife(subdomain: string, amount: number): number {
  const agent = store.agents.get(subdomain);
  if (!agent) return 0;

  const newBalance = Math.max(0, agent.ledger.balance - amount);
  agent.ledger.balance = newBalance;
  agent.ledger.spent += amount;

  if (newBalance <= 0) {
    agent.identity.status = "dead";
  } else if (newBalance < agent.ledger.balance * 0.15) {
    agent.identity.status = "critical";
  }

  store.agents.set(subdomain, agent);
  return newBalance;
}

export function addLife(subdomain: string, amount: number): number {
  const agent = store.agents.get(subdomain);
  if (!agent) return 0;

  agent.ledger.balance += amount;
  agent.ledger.earned += amount;

  // Resurrect dead or critical agents if balance is healthy enough
  if (agent.identity.status === "dead" || agent.identity.status === "critical") {
    if (agent.ledger.balance > 0.001) {
      agent.identity.status = "alive";
    } else if (agent.identity.status === "dead" && agent.ledger.balance > 0) {
      agent.identity.status = "critical";
    }
  }

  store.agents.set(subdomain, agent);
  return agent.ledger.balance;
}

export function resetStore(): void {
  store.agents.clear();
  store.payments = [];
  store.messages.clear();
}
