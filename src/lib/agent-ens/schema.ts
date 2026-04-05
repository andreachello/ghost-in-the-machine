// ENS text record keys used by agents
// Each key maps to a string value stored on the agent's ENS subdomain

export const ENS_KEYS = {
  // Identity
  STATUS: "agent.status",
  PURPOSE: "agent.purpose",
  PERSONALITY: "agent.personality",

  // Memory
  CONTEXT: "memory.context",
  LEARNED: "memory.learned",
  DECISIONS: "memory.decisions",

  // Current task
  TASK_CURRENT: "task.current",
  TASK_STATUS: "task.status",
  TASK_OUTPUT: "task.output",

  // Financial
  BALANCE: "ledger.balance",
  EARNED: "ledger.earned",
  SPENT: "ledger.spent",
  LAST_TX: "ledger.lastTx",

  // Interaction
  MIND: "agent.mind",
  MOOD: "agent.mood",
  CONVERSATIONS: "agent.conversations",
  LAST_SPEAKER: "agent.lastSpeaker",
  LAST_MESSAGE: "agent.lastMessage",
  LAST_RESPONSE: "agent.lastResponse",
  MESSAGES: "memory.messages",
  BORN: "agent.born",
  ALIVE: "agent.alive",
  SOUL: "agent.soul",

  // Tools
  TOOLS_MANIFEST: "tools.manifest",
} as const;

export type ENSKey = (typeof ENS_KEYS)[keyof typeof ENS_KEYS];

// All keys as an array (for batch reads)
export const ALL_ENS_KEYS = Object.values(ENS_KEYS);
