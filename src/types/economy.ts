export type AgentRole = "marketing" | "engineering" | "sales" | "research" | "support" | "finance" | "judge";

export type AgentHealth = "thriving" | "healthy" | "struggling" | "critical" | "dead";

export type CommissionStatus = "pending" | "in_progress" | "delivered" | "disputed" | "completed" | "rejected";

export type TransactionType = "earn" | "burn" | "commission_pay" | "commission_receive" | "topup" | "evaluation";

export interface EconomyAgent {
  id: string;
  subdomain: string;          // marketing.acme.eth
  role: AgentRole;
  label: string;               // "Marketing Agent"
  goal: string;
  creditBalance: number;
  startingBalance: number;
  lifetimeEarned: number;
  lifetimeSpent: number;
  earnRate: number;            // credits per hour (rolling avg)
  burnRate: number;            // credits per hour (rolling avg)
  status: AgentHealth;
  activeCommissions: number;   // currently working on
  completedTasks: number;
  lastActionTimestamp: number;
  lastActionDescription: string;
}

export interface Commission {
  id: string;
  fromAgentId: string;
  toAgentId: string;
  task: string;
  creditCost: number;
  status: CommissionStatus;
  createdAt: number;
  completedAt?: number;
  evaluation?: string;
}

export interface CreditTransaction {
  id: string;
  agentId: string;
  type: TransactionType;
  amount: number;              // positive = credit, negative = debit
  description: string;
  relatedAgentId?: string;     // for commissions
  relatedCommissionId?: string;
  timestamp: number;
}

export interface EconomyState {
  agents: EconomyAgent[];
  commissions: Commission[];
  transactions: CreditTransaction[];
  totalCreditsInCirculation: number;
  totalTransactionsToday: number;
  systemVelocity: number;      // credits moved per hour
  agentsAtRisk: number;
}

export interface ActionCost {
  action: string;
  category: "cheap" | "medium" | "expensive";
  cost: number;
  description: string;
}

// Agent role metadata
export const AGENT_ROLES: Record<AgentRole, {
  label: string;
  goal: string;
  color: string;
  icon: string;
}> = {
  marketing: {
    label: "Marketing",
    goal: "Grow audience, generate leads, build brand presence",
    color: "oklch(0.7 0.18 330)",
    icon: "M",
  },
  engineering: {
    label: "Engineering",
    goal: "Ship features, fix bugs, maintain system health",
    color: "oklch(0.7 0.15 270)",
    icon: "E",
  },
  sales: {
    label: "Sales",
    goal: "Convert leads, close deals, expand accounts",
    color: "oklch(0.7 0.15 30)",
    icon: "S",
  },
  research: {
    label: "Research",
    goal: "Surface insights, track competitors, identify opportunities",
    color: "oklch(0.7 0.15 150)",
    icon: "R",
  },
  support: {
    label: "Support",
    goal: "Resolve issues, maintain satisfaction, reduce escalations",
    color: "oklch(0.7 0.12 200)",
    icon: "Su",
  },
  finance: {
    label: "Finance",
    goal: "Treasury health, credit allocation, risk flagging",
    color: "oklch(0.7 0.15 80)",
    icon: "F",
  },
  judge: {
    label: "Judge",
    goal: "Evaluate agent outputs, validate quality, adjudicate disputes",
    color: "oklch(0.6 0.1 0)",
    icon: "J",
  },
};

export const ACTION_COSTS: ActionCost[] = [
  { action: "Read ENS record", category: "cheap", cost: 1, description: "Query agent or company records" },
  { action: "Check balance", category: "cheap", cost: 0, description: "Read own credit balance" },
  { action: "Status update", category: "cheap", cost: 1, description: "Post status to the org" },
  { action: "Read agent output", category: "cheap", cost: 2, description: "Read another agent's published work" },
  { action: "Web search", category: "medium", cost: 5, description: "Search for external information" },
  { action: "Peer review request", category: "medium", cost: 6, description: "Ask another agent to review work" },
  { action: "Write content", category: "medium", cost: 8, description: "Create and publish content" },
  { action: "LLM call", category: "medium", cost: 10, description: "Call language model for reasoning" },
  { action: "External API", category: "expensive", cost: 15, description: "Call third-party service" },
  { action: "Commission agent", category: "expensive", cost: 20, description: "Hire another agent for a task" },
  { action: "Multi-step chain", category: "expensive", cost: 40, description: "Long reasoning chain" },
  { action: "Spawn sub-agent", category: "expensive", cost: 50, description: "Create a temporary sub-agent" },
];
