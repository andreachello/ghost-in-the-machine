import type { Signal, WorkCompletionData } from "@/types/signal";

interface GitHubPREvent {
  action: string;
  pull_request: {
    title: string;
    html_url: string;
    merged: boolean;
    labels: Array<{ name: string }>;
    user: { login: string };
  };
}

interface GitHubPushEvent {
  ref: string;
  commits: Array<{
    message: string;
    author: { username: string };
  }>;
}

/**
 * Parse a GitHub webhook payload into signals.
 * Looks for ENS subdomain references in PR labels or commit messages.
 * Convention: label format "payroll:alice" or commit message contains "[alice.acme.eth]"
 */
export function parseGitHubWebhook(
  eventType: string,
  payload: Record<string, unknown>
): Signal[] {
  if (eventType === "pull_request") {
    return parsePREvent(payload as unknown as GitHubPREvent);
  }
  if (eventType === "push") {
    return parsePushEvent(payload as unknown as GitHubPushEvent);
  }
  return [];
}

function parsePREvent(event: GitHubPREvent): Signal[] {
  // Only process merged PRs
  if (event.action !== "closed" || !event.pull_request.merged) {
    return [];
  }

  const signals: Signal[] = [];
  const payrollLabels = event.pull_request.labels.filter((l) =>
    l.name.startsWith("payroll:")
  );

  for (const label of payrollLabels) {
    const employeeName = label.name.replace("payroll:", "");
    const parentDomain = process.env.NEXT_PUBLIC_PARENT_DOMAIN || "acme.eth";

    const data: WorkCompletionData = {
      kind: "work_completion",
      description: `PR merged: ${event.pull_request.title}`,
      reference: event.pull_request.html_url,
    };

    signals.push({
      id: crypto.randomUUID(),
      type: "work_completion",
      source: "github",
      targetSubdomain: `${employeeName}.${parentDomain}`,
      timestamp: Date.now(),
      data,
      processed: false,
    });
  }

  return signals;
}

function parsePushEvent(event: GitHubPushEvent): Signal[] {
  const signals: Signal[] = [];
  const ensPattern = /\[([a-z0-9-]+\.[a-z0-9-]+\.eth)\]/i;

  for (const commit of event.commits) {
    const match = commit.message.match(ensPattern);
    if (match) {
      const data: WorkCompletionData = {
        kind: "work_completion",
        description: `Commit: ${commit.message.split("\n")[0]}`,
      };

      signals.push({
        id: crypto.randomUUID(),
        type: "work_completion",
        source: "github",
        targetSubdomain: match[1],
        timestamp: Date.now(),
        data,
        processed: false,
      });
    }
  }

  return signals;
}
