"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSignals, useDecisions } from "@/hooks/use-store-data";

const typeColors: Record<string, string> = {
  work_completion: "bg-blue-500/10 text-blue-400",
  time_based: "bg-purple-500/10 text-purple-400",
  financial: "bg-green-500/10 text-green-400",
  human: "bg-orange-500/10 text-orange-400",
};

const sourceLabels: Record<string, string> = {
  github: "GitHub",
  cron: "Cron",
  treasury_monitor: "Treasury",
  dashboard: "Dashboard",
  manual: "Manual",
};

export default function SignalsPage() {
  const { data: signals = [] } = useSignals();
  const { data: decisions = [] } = useDecisions();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Signal Feed</h2>
        <p className="text-muted-foreground text-sm">
          Real-time events that trigger the payroll agent
        </p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {["work_completion", "time_based", "financial", "human"].map(
          (type) => (
            <Card key={type}>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground capitalize">
                  {type.replace("_", " ")}
                </p>
                <p className="text-2xl font-bold mt-1">
                  {signals.filter((s) => s.type === type).length}
                </p>
              </CardContent>
            </Card>
          )
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            All Signals ({signals.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[500px]">
            {signals.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No signals received yet. Send a GitHub webhook, trigger a time
                signal, or use the manual trigger on an employee page.
              </p>
            ) : (
              <div className="space-y-2">
                {signals.map((signal) => {
                  const decision = decisions.find(
                    (d) => d.signalId === signal.id
                  );
                  return (
                    <div
                      key={signal.id}
                      className="flex items-start justify-between p-3 rounded-md border border-border hover:bg-accent/30 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${typeColors[signal.type] || ""}`}
                          >
                            {signal.type.replace("_", " ")}
                          </span>
                          <Badge variant="outline" className="text-xs">
                            {sourceLabels[signal.source] || signal.source}
                          </Badge>
                          {signal.processed && (
                            <span className="text-xs text-green-500">
                              processed
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-mono">
                          {signal.targetSubdomain}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {signal.data.kind === "work_completion" &&
                            signal.data.description}
                          {signal.data.kind === "time_based" &&
                            `${signal.data.period} period: ${signal.data.periodStart} to ${signal.data.periodEnd}`}
                          {signal.data.kind === "human" &&
                            `${signal.data.action} by ${signal.data.actor}`}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0 ml-4">
                        <p className="text-xs text-muted-foreground">
                          {new Date(signal.timestamp).toLocaleTimeString()}
                        </p>
                        {decision && (
                          <Badge
                            variant={
                              decision.action === "pay"
                                ? "default"
                                : decision.action === "reject"
                                  ? "destructive"
                                  : "secondary"
                            }
                            className="text-xs mt-1"
                          >
                            {decision.action} ${decision.amount}
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
