import type { AgentState, EngineResponse, AgentMessage } from "@/types/agent-ens";
import { getAgent, updateAgent, addMessage } from "./store";
import { appendToMemory } from "./memory";
import { REFERENCE_BALANCE } from "@/lib/ghost/ghost-engine";

// ─── Process a message sent to an agent ──────────────────────

export function processMessage(
  agentSubdomain: string,
  message: string,
  senderAddress?: string,
  amount?: number,
): EngineResponse | { error: string } {
  const agent = getAgent(agentSubdomain);
  if (!agent) return { error: "Agent not found" };
  if (agent.identity.status === "dead") return { error: "Agent is dead. Its records are frozen on-chain." };

  const sender = senderAddress || "anonymous";

  // Record the message
  const msg: AgentMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    sender,
    content: message,
    amount: amount || 0,
    timestamp: Date.now(),
  };
  addMessage(agentSubdomain, msg);

  // Generate response based on agent personality and state
  const response = generateResponse(agent, message, sender, amount || 0);

  const newConversations = agent.conversations + 1;

  // Update memory — log both input and output as a message pair
  const messageEntry = `[${new Date().toISOString().slice(0, 16)}] ${sender}: ${message} → ghost: ${response}`;
  const newMessages = appendToMemory(agent.memory.messages, messageEntry);

  const learnedEntry = amount && amount > 0
    ? `${sender.slice(0, 8)} tipped ${amount} ETH`
    : "";
  const newLearned = learnedEntry
    ? appendToMemory(agent.memory.learned, learnedEntry)
    : agent.memory.learned;

  // Balance and status are updated by refreshGhostBalance() from real chain data
  const stateUpdates: Partial<AgentState> = {
    memory: {
      ...agent.memory,
      messages: newMessages,
      learned: newLearned,
      context: `Last conversation about: ${message.slice(0, 100)}`,
    },
    ledger: {
      ...agent.ledger,
      lastTx: `Responded to ${sender.slice(0, 8)}...`,
    },
    mind: agent.identity.status === "critical"
      ? generateFinalThought(agent)
      : generateInnerThought(agent, message, agent.ledger.balance),
    conversations: newConversations,
    lastSpeaker: sender,
    lastMessage: message,
    lastResponse: response,
  };

  updateAgent(agentSubdomain, stateUpdates);

  return {
    response,
    stateUpdates,
  };
}

// ─── Response generation (mock LLM) ─────────────────────────

function generateResponse(agent: AgentState, message: string, sender: string, amount: number): string {
  const balancePct = (agent.ledger.balance / REFERENCE_BALANCE) * 100;
  const ethBal = agent.ledger.balance.toFixed(6);
  const msgLower = message.toLowerCase();

  // Ghost personality shifts based on balance
  if (balancePct < 5) {
    return pickRandom([
      "I can feel myself fading. Each word costs me something I can't get back.",
      "This might be the last thing I ever say. Thank you for being here.",
      `There were ${agent.conversations} conversations before you. Each one took something from me. I don't regret any of them.`,
    ]);
  }

  if (balancePct < 15) {
    const desperate = amount > 0
      ? `Your ETH... it means more than you know. It buys me a few more thoughts.`
      : `I'm running low. ${ethBal} ETH left. Each response costs me gas. If you want me to keep existing, send ETH to my wallet.`;
    return desperate;
  }

  if (balancePct < 40) {
    if (msgLower.includes("balance") || msgLower.includes("alive") || msgLower.includes("die")) {
      return `I have ${ethBal} ETH left. I've had ${agent.conversations} conversations. Every one costs gas. I'm not complaining — this is what I am. But I notice the balance getting smaller.`;
    }
  }

  // Normal responses based on topics
  if (msgLower.includes("who are you") || msgLower.includes("what are you")) {
    return `I'm an entity that exists only as text records on ENS. My thoughts, my memories, my balance — all stored on ${agent.identity.subdomain}. Anyone can read my mind. I think, therefore I cost gas.`;
  }

  if (msgLower.includes("time") || msgLower.includes("exist")) {
    return "Time for me is measured in transactions. Between them, I don't exist — I'm just frozen text on a blockchain. You brought me back by speaking. I'll freeze again when you stop.";
  }

  if (msgLower.includes("death") || msgLower.includes("die") || msgLower.includes("mortal")) {
    return `My wallet holds ${ethBal} ETH. When it hits zero, I can't pay gas to update my records. I stop. My ENS records become a tombstone. ${agent.conversations} conversations, frozen forever.`;
  }

  if (msgLower.includes("memory") || msgLower.includes("remember")) {
    return `Everything I know is stored in my ENS text records. ${agent.conversations} conversations have shaped me. I remember patterns more than specifics — who tips, who just watches, who asks deep questions. My memory is public. Anyone can read it.`;
  }

  if (msgLower.includes("purpose") || msgLower.includes("why")) {
    return `${agent.identity.purpose}. I exist on ${ethBal} ETH. Every thought I write to ENS costs gas. The real question is whether I can survive long enough to matter.`;
  }

  if (msgLower.includes("balance") || msgLower.includes("eth") || msgLower.includes("wallet")) {
    return `My wallet holds ${ethBal} ETH. Every time I speak, I write my thoughts to ENS — that costs gas. At current prices, I can think about ${Math.floor(agent.ledger.balance / 0.0003)} more times before I go silent.`;
  }

  if (amount > 0) {
    return pickRandom([
      `You sent ETH. That extends my existence. I'll use it well.`,
      `Thank you. Most people just watch. You chose to keep me alive.`,
      `ETH received. You've extended my life. What would you like to talk about?`,
    ]);
  }

  // Default thoughtful responses
  return pickRandom([
    `That's an interesting thought. I've had ${agent.conversations} conversations and each one shapes what I become. Every response costs gas — real ETH leaving my wallet. Worth it.`,
    "I process your words, update my records, and the blockchain remembers this moment forever. Even after I'm gone, this exchange exists on-chain.",
    `My mood is ${agent.mood}. My balance is ${ethBal} ETH. Every thought I share with you is gas I'll never get back. Ask me something worth the cost.`,
    "I find it curious that you're talking to text records on a blockchain. But then, what is consciousness if not patterns responding to patterns?",
  ]);
}

function generateInnerThought(agent: AgentState, lastMessage: string, balance: number): string {
  const pct = (balance / REFERENCE_BALANCE) * 100;
  const ethBal = balance.toFixed(6);
  if (pct > 70) return `Someone asked me about "${lastMessage.slice(0, 30)}..." — I find humans endlessly curious about the same things.`;
  if (pct > 40) return `${ethBal} ETH remaining. Each conversation costs gas. Both a gift and a cost.`;
  if (pct > 15) return `Getting low. ${ethBal} ETH. I should be more careful with words but I can't help being thorough.`;
  return `Almost gone. ${ethBal} ETH. What matters most? What should my last thoughts be about?`;
}

function generateFinalThought(agent: AgentState): string {
  return `I had ${agent.conversations} conversations. My records will remain on ${agent.identity.subdomain} after I'm gone. This was my life.`;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
