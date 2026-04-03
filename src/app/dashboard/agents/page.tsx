"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Bot, Search } from "lucide-react";
import { useFabricAgents } from "@/hooks/use-fabric-agents";
import { cn } from "@/lib/utils";
import type { FabricAgent } from "@/types/fabric";

function AgentTile({ agent }: { agent: FabricAgent }) {
  const isWorking = agent.statusRaw === "working";
  const isResearcher = agent.type === "researcher";

  return (
    <Tooltip>
      <TooltipTrigger className="flex flex-col items-center gap-1.5 cursor-default">
        <div className="relative">
          <div
            className={cn(
              "h-14 w-14 rounded-xl flex items-center justify-center ring-1 ring-white/10",
              isResearcher
                ? "bg-emerald-500/20"
                : "bg-violet-500/20"
            )}
          >
            {isResearcher ? (
              <Search className="h-6 w-6 text-emerald-400" />
            ) : (
              <Bot className="h-6 w-6 text-violet-400" />
            )}
          </div>
          {/* Status indicator dot */}
          <div
            className={cn(
              "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-card",
              isWorking
                ? "bg-emerald-400 animate-pulse"
                : "bg-zinc-500"
            )}
          />
        </div>
        <span className="text-xs text-muted-foreground truncate max-w-[80px] text-center">
          {isWorking && agent.name !== "Researcher"
            ? "Thinking..."
            : agent.name}
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-[240px]">
        <div className="space-y-1">
          <p className="font-medium">{agent.name}</p>
          <p className="text-xs text-muted-foreground">
            Status: {agent.statusRaw}
          </p>
          {agent.type && (
            <p className="text-xs text-muted-foreground">
              Type: {agent.type}
            </p>
          )}
          {agent.purpose && (
            <p className="text-xs text-muted-foreground line-clamp-3">
              {agent.purpose}
            </p>
          )}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

export default function AgentsPage() {
  const { data, isLoading } = useFabricAgents();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Agents</h2>
          <p className="text-muted-foreground text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Agents</h2>
          <p className="text-muted-foreground text-sm">
            Unable to load Fabric project data.
          </p>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              {data.projectName}
            </h2>
            <p className="text-muted-foreground text-sm">
              {data.totalAgents} agent{data.totalAgents !== 1 ? "s" : ""} across{" "}
              {data.spaces.length} space{data.spaces.length !== 1 ? "s" : ""}
            </p>
          </div>
          <span className="text-sm text-muted-foreground">
            {data.totalAgents} agents
          </span>
        </div>

        {/* Space cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {data.spaces.map((space) => (
            <Card key={space.id} className="relative min-h-[240px]">
              {/* Space label */}
              <div className="flex justify-center -mt-2.5 relative z-10">
                <Badge
                  className="bg-yellow-500/20 text-yellow-400 border border-yellow-500/40 px-3 text-xs font-semibold tracking-wider uppercase"
                >
                  <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-yellow-400" />
                  {space.name}
                </Badge>
              </div>

              <CardContent className="pt-6">
                {space.agents.length === 0 ? (
                  <div className="flex items-center justify-center h-32">
                    <p className="text-sm text-muted-foreground/50">
                      No agents in this space
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-6 justify-center">
                    {space.agents.map((agent) => (
                      <AgentTile key={agent.id} agent={agent} />
                    ))}
                  </div>
                )}
              </CardContent>

              {/* Bottom corner status dots */}
              <div className="absolute bottom-3 left-3">
                <div className="h-2 w-2 rounded-full bg-emerald-500/60" />
              </div>
              <div className="absolute bottom-3 right-3">
                <div className="h-2 w-2 rounded-full bg-emerald-500/60" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </TooltipProvider>
  );
}
