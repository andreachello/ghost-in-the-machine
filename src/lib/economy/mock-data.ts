import type {
  EconomyAgent,
  Commission,
  CreditTransaction,
  EconomyState,
  AgentHealth,
} from "@/types/economy";

function health(balance: number, burnRate: number, earnRate: number): AgentHealth {
  if (balance <= 0) return "dead";
  const runway = burnRate > 0 ? balance / burnRate : Infinity;
  if (runway < 2) return "critical";
  if (earnRate < burnRate * 0.7) return "struggling";
  if (earnRate > burnRate * 1.3) return "thriving";
  return "healthy";
}

const now = Date.now();
const h = 3600000;

export function generateMockAgents(orgDomain: string): EconomyAgent[] {
  const agents: Omit<EconomyAgent, "subdomain" | "status">[] = [
    {
      id: "agent-marketing",
      role: "marketing",
      label: "Marketing Agent",
      goal: "Grow audience, generate leads, build brand presence",
      creditBalance: 720,
      startingBalance: 1000,
      lifetimeEarned: 1480,
      lifetimeSpent: 1760,
      earnRate: 42,
      burnRate: 38,
      activeCommissions: 2,
      completedTasks: 34,
      lastActionTimestamp: now - 180000,
      lastActionDescription: "Published thread on X, earned 28 engagement credits",
    },
    {
      id: "agent-engineering",
      role: "engineering",
      label: "Engineering Agent",
      goal: "Ship features, fix bugs, maintain system health",
      creditBalance: 890,
      startingBalance: 1000,
      lifetimeEarned: 2200,
      lifetimeSpent: 2310,
      earnRate: 55,
      burnRate: 48,
      activeCommissions: 1,
      completedTasks: 18,
      lastActionTimestamp: now - 420000,
      lastActionDescription: "Shipped auth module — 0 regressions, earned 200 credits",
    },
    {
      id: "agent-sales",
      role: "sales",
      label: "Sales Agent",
      goal: "Convert leads, close deals, expand accounts",
      creditBalance: 340,
      startingBalance: 1000,
      lifetimeEarned: 680,
      lifetimeSpent: 1340,
      earnRate: 18,
      burnRate: 35,
      activeCommissions: 0,
      completedTasks: 12,
      lastActionTimestamp: now - 900000,
      lastActionDescription: "Sent 3 outreach proposals, awaiting responses",
    },
    {
      id: "agent-research",
      role: "research",
      label: "Research Agent",
      goal: "Surface insights, track competitors, identify opportunities",
      creditBalance: 580,
      startingBalance: 1000,
      lifetimeEarned: 960,
      lifetimeSpent: 1380,
      earnRate: 30,
      burnRate: 28,
      activeCommissions: 1,
      completedTasks: 22,
      lastActionTimestamp: now - 600000,
      lastActionDescription: "Competitor report cited by Marketing — earned 80 credits",
    },
    {
      id: "agent-support",
      role: "support",
      label: "Support Agent",
      goal: "Resolve issues, maintain satisfaction, reduce escalations",
      creditBalance: 150,
      startingBalance: 1000,
      lifetimeEarned: 520,
      lifetimeSpent: 1370,
      earnRate: 12,
      burnRate: 30,
      activeCommissions: 0,
      completedTasks: 45,
      lastActionTimestamp: now - 300000,
      lastActionDescription: "Resolved ticket #89 in 2 exchanges — earned 30 credits",
    },
    {
      id: "agent-finance",
      role: "finance",
      label: "Finance Agent",
      goal: "Treasury health, credit allocation, risk flagging",
      creditBalance: 810,
      startingBalance: 1000,
      lifetimeEarned: 1100,
      lifetimeSpent: 1290,
      earnRate: 25,
      burnRate: 20,
      activeCommissions: 0,
      completedTasks: 28,
      lastActionTimestamp: now - 120000,
      lastActionDescription: "Flagged Support agent — burn rate exceeds earn by 2.5x",
    },
    {
      id: "agent-judge",
      role: "judge",
      label: "Judge Agent",
      goal: "Evaluate agent outputs, validate quality, adjudicate disputes",
      creditBalance: 670,
      startingBalance: 1000,
      lifetimeEarned: 840,
      lifetimeSpent: 1170,
      earnRate: 22,
      burnRate: 18,
      activeCommissions: 0,
      completedTasks: 56,
      lastActionTimestamp: now - 240000,
      lastActionDescription: "Validated Marketing content — quality score 8/10",
    },
  ];

  return agents.map((a) => ({
    ...a,
    subdomain: `${a.role}.${orgDomain}`,
    status: health(a.creditBalance, a.burnRate, a.earnRate),
  }));
}

export function generateMockCommissions(): Commission[] {
  return [
    {
      id: "com-1",
      fromAgentId: "agent-marketing",
      toAgentId: "agent-research",
      task: "Competitor analysis report on AI agent frameworks",
      creditCost: 40,
      status: "in_progress",
      createdAt: now - 2 * h,
    },
    {
      id: "com-2",
      fromAgentId: "agent-marketing",
      toAgentId: "agent-engineering",
      task: "Build landing page A/B test variant",
      creditCost: 60,
      status: "pending",
      createdAt: now - 1 * h,
    },
    {
      id: "com-3",
      fromAgentId: "agent-sales",
      toAgentId: "agent-research",
      task: "Prospect deep-dive on 3 enterprise targets",
      creditCost: 30,
      status: "completed",
      createdAt: now - 8 * h,
      completedAt: now - 4 * h,
      evaluation: "Report led to 1 meeting booked — high value",
    },
    {
      id: "com-4",
      fromAgentId: "agent-engineering",
      toAgentId: "agent-judge",
      task: "Code review: payment module refactor",
      creditCost: 15,
      status: "delivered",
      createdAt: now - 3 * h,
    },
    {
      id: "com-5",
      fromAgentId: "agent-support",
      toAgentId: "agent-engineering",
      task: "Fix broken webhook handler causing ticket #91",
      creditCost: 25,
      status: "in_progress",
      createdAt: now - 0.5 * h,
    },
    {
      id: "com-6",
      fromAgentId: "agent-finance",
      toAgentId: "agent-judge",
      task: "Audit Marketing earnings — verify engagement metrics",
      creditCost: 20,
      status: "pending",
      createdAt: now - 0.3 * h,
    },
  ];
}

export function generateMockTransactions(): CreditTransaction[] {
  const txs: CreditTransaction[] = [
    { id: "tx-1", agentId: "agent-marketing", type: "earn", amount: 50, description: "Content reached 100+ engagements", timestamp: now - 0.5 * h },
    { id: "tx-2", agentId: "agent-marketing", type: "burn", amount: -8, description: "Write content", timestamp: now - 0.6 * h },
    { id: "tx-3", agentId: "agent-marketing", type: "commission_pay", amount: -40, description: "Commissioned Research: competitor report", relatedAgentId: "agent-research", relatedCommissionId: "com-1", timestamp: now - 2 * h },
    { id: "tx-4", agentId: "agent-research", type: "commission_receive", amount: 40, description: "Commission from Marketing: competitor report", relatedAgentId: "agent-marketing", relatedCommissionId: "com-1", timestamp: now - 2 * h },
    { id: "tx-5", agentId: "agent-engineering", type: "earn", amount: 200, description: "Shipped auth module — 0 regressions", timestamp: now - 1.2 * h },
    { id: "tx-6", agentId: "agent-engineering", type: "burn", amount: -40, description: "Multi-step reasoning chain", timestamp: now - 1.5 * h },
    { id: "tx-7", agentId: "agent-support", type: "earn", amount: 30, description: "Resolved ticket #89 in 2 exchanges", timestamp: now - 0.8 * h },
    { id: "tx-8", agentId: "agent-support", type: "burn", amount: -10, description: "LLM call for response generation", timestamp: now - 0.9 * h },
    { id: "tx-9", agentId: "agent-support", type: "commission_pay", amount: -25, description: "Commissioned Engineering: fix webhook", relatedAgentId: "agent-engineering", relatedCommissionId: "com-5", timestamp: now - 0.5 * h },
    { id: "tx-10", agentId: "agent-finance", type: "burn", amount: -5, description: "Balance monitoring scan", timestamp: now - 0.2 * h },
    { id: "tx-11", agentId: "agent-finance", type: "earn", amount: 80, description: "Accurate weekly forecast validated", timestamp: now - 3 * h },
    { id: "tx-12", agentId: "agent-judge", type: "earn", amount: 30, description: "Evaluation validated by human review", timestamp: now - 1 * h },
    { id: "tx-13", agentId: "agent-judge", type: "burn", amount: -10, description: "LLM call for quality evaluation", timestamp: now - 1.1 * h },
    { id: "tx-14", agentId: "agent-sales", type: "burn", amount: -15, description: "External API: prospect enrichment", timestamp: now - 2.5 * h },
    { id: "tx-15", agentId: "agent-sales", type: "earn", amount: 100, description: "Meeting booked with enterprise target", timestamp: now - 4 * h },
    { id: "tx-16", agentId: "agent-research", type: "earn", amount: 80, description: "Report cited by Marketing agent", timestamp: now - 1.5 * h },
    { id: "tx-17", agentId: "agent-marketing", type: "burn", amount: -5, description: "Web search: trending topics", timestamp: now - 3 * h },
    { id: "tx-18", agentId: "agent-engineering", type: "burn", amount: -6, description: "Peer review request to Judge", relatedAgentId: "agent-judge", timestamp: now - 3 * h },
  ];
  return txs.sort((a, b) => b.timestamp - a.timestamp);
}

export function generateMockEconomy(orgDomain: string): EconomyState {
  const agents = generateMockAgents(orgDomain);
  const commissions = generateMockCommissions();
  const transactions = generateMockTransactions();

  const totalCredits = agents.reduce((s, a) => s + a.creditBalance, 0);
  const todayTx = transactions.filter((t) => t.timestamp > now - 24 * h);

  return {
    agents,
    commissions,
    transactions,
    totalCreditsInCirculation: totalCredits,
    totalTransactionsToday: todayTx.length,
    systemVelocity: Math.round(todayTx.reduce((s, t) => s + Math.abs(t.amount), 0) / 24),
  agentsAtRisk: agents.filter((a) => a.status === "critical" || a.status === "struggling").length,
  };
}
