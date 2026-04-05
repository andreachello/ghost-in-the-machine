/** A live agent channel derived from an ENS subdomain */
export interface AgentChannel {
  /** Full ENS name, e.g. "ghost.wysdom.eth" */
  name: string;
  /** Subdomain label, e.g. "ghost" */
  label: string;
  /** Owner address */
  owner: string;
  /** Agent status from ENS text record */
  status: "alive" | "working" | "idle" | "critical" | "dead" | "unknown";
  /** Agent mood from ENS text record */
  mood: string;
  /** Last known action / mind text */
  lastAction: string;
  /** Number of conversations */
  conversations: number;
  /** Deterministic color for this channel */
  color: string;
}

/** Generate a deterministic oklch color from a string */
export function labelToColor(label: string): string {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = label.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = ((hash % 360) + 360) % 360;
  return `oklch(0.7 0.15 ${hue})`;
}
