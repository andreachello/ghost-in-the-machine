"use client";

import { useState } from "react";
import type { Employee } from "@/types/employee";
import type { FabricAgent } from "@/types/fabric";
import { useSendSignal } from "@/hooks/use-store-data";
import { AddEmployeeForm } from "./add-employee-form";

// ─── Room definitions ────────────────────────────────────────

interface Room {
  id: string;
  label: string;
  description: string;
  color: string;        // oklch accent
  icon: string;         // emoji-ish text icon
  roleMatch: (role: string) => boolean;
  gridArea: string;     // CSS grid-area name
}

const rooms: Room[] = [
  {
    id: "engineering",
    label: "Engineering",
    description: "Builders & developers",
    color: "oklch(0.7 0.15 270)",
    icon: "E",
    roleMatch: (r) => /engineer|dev|frontend|backend|fullstack|software|sre|infra|platform/i.test(r),
    gridArea: "eng",
  },
  {
    id: "design",
    label: "Design",
    description: "Product & visual design",
    color: "oklch(0.7 0.18 330)",
    icon: "D",
    roleMatch: (r) => /design|ui|ux|creative|brand/i.test(r),
    gridArea: "des",
  },
  {
    id: "operations",
    label: "Operations",
    description: "Ops, PM, and coordination",
    color: "oklch(0.7 0.15 150)",
    icon: "O",
    roleMatch: (r) => /ops|operations|project|manager|pm|coordinator|lead|chief|ceo|cto|cfo/i.test(r),
    gridArea: "ops",
  },
  {
    id: "finance",
    label: "Finance & Legal",
    description: "Treasury, compliance, contracts",
    color: "oklch(0.7 0.15 80)",
    icon: "F",
    roleMatch: (r) => /financ|account|legal|compliance|audit|treasury|controller/i.test(r),
    gridArea: "fin",
  },
  {
    id: "sales",
    label: "Growth",
    description: "Sales, marketing, BD",
    color: "oklch(0.7 0.15 30)",
    icon: "G",
    roleMatch: (r) => /sales|market|growth|bd|business|community|content/i.test(r),
    gridArea: "sal",
  },
  {
    id: "general",
    label: "Open Floor",
    description: "Unassigned & general",
    color: "oklch(0.6 0.05 270)",
    icon: "?",
    roleMatch: () => true, // catchall
    gridArea: "gen",
  },
];

// ─── Agent role mapping ──────────────────────────────────────

interface OfficerAgent {
  id: string;
  name: string;
  role: string;
  status: "idle" | "working";
  roomId: string;
  color: string;
}

function mapAgentsToOfficers(agents: FabricAgent[]): OfficerAgent[] {
  // Map fabric agents to office roles based on name/purpose
  return agents.map((a, i) => {
    const nameLower = (a.name + " " + (a.purpose || "")).toLowerCase();
    let role = "Overseer";
    let roomId = "general";

    if (/hr|human|people|hiring|onboard/i.test(nameLower)) {
      role = "HR Officer";
      roomId = "operations";
    } else if (/compliance|legal|audit|regulat/i.test(nameLower)) {
      role = "Compliance";
      roomId = "finance";
    } else if (/financ|treasury|pay|budget/i.test(nameLower)) {
      role = "Finance";
      roomId = "finance";
    } else if (/research|analys|data|explore/i.test(nameLower)) {
      role = "Researcher";
      roomId = "engineering";
    } else if (/design|creative|ui|ux/i.test(nameLower)) {
      role = "Design Lead";
      roomId = "design";
    } else if (/sales|growth|market|bd/i.test(nameLower)) {
      role = "Growth";
      roomId = "sales";
    } else if (/develop|engineer|code|build|implement/i.test(nameLower)) {
      role = "Tech Lead";
      roomId = "engineering";
    } else {
      // Distribute unmatched agents across rooms
      const fallbackRooms = ["operations", "engineering", "finance", "general"];
      roomId = fallbackRooms[i % fallbackRooms.length];
    }

    return {
      id: a.id,
      name: a.name,
      role,
      status: a.statusRaw,
      roomId,
      color: roomId === "engineering" ? "violet" : roomId === "finance" ? "amber" : roomId === "operations" ? "emerald" : roomId === "design" ? "pink" : roomId === "sales" ? "orange" : "zinc",
    };
  });
}

// ─── Assign employees to rooms ───────────────────────────────

function assignRoom(employee: Employee): string {
  for (const room of rooms) {
    if (room.id === "general") continue; // skip catchall
    if (room.roleMatch(employee.role)) return room.id;
  }
  return "general";
}

// ─── Components ──────────────────────────────────────────────

interface OfficeMapProps {
  employees: Employee[];
  agents: OfficerAgent[];
  orgDomain: string;
}

export function OfficeMap({ employees, agents, orgDomain }: OfficeMapProps) {
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);

  // Group employees by room
  const employeesByRoom: Record<string, Employee[]> = {};
  rooms.forEach((r) => (employeesByRoom[r.id] = []));
  employees.forEach((emp) => {
    const roomId = assignRoom(emp);
    employeesByRoom[roomId].push(emp);
  });

  // Group agents by room
  const agentsByRoom: Record<string, OfficerAgent[]> = {};
  rooms.forEach((r) => (agentsByRoom[r.id] = []));
  agents.forEach((a) => {
    if (agentsByRoom[a.roomId]) agentsByRoom[a.roomId].push(a);
    else agentsByRoom["general"].push(a);
  });

  const selectedRoomData = selectedRoom ? rooms.find((r) => r.id === selectedRoom) : null;

  return (
    <div className="animate-fade-in">
      {/* Floor plan header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground/40">Floor Plan</div>
          <div className="flex items-center gap-4 ml-4">
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-[10px] text-muted-foreground/40">Employee</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-sm bg-violet-500" />
              <span className="text-[10px] text-muted-foreground/40">Agent</span>
            </div>
          </div>
        </div>
        {selectedRoom && (
          <button
            onClick={() => { setSelectedRoom(null); setSelectedPerson(null); }}
            className="text-xs text-muted-foreground/50 hover:text-muted-foreground transition-colors"
          >
            Back to overview
          </button>
        )}
      </div>

      {/* The map */}
      {!selectedRoom ? (
        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns: "1fr 1fr 1fr",
            gridTemplateRows: "auto auto auto",
            gridTemplateAreas: `
              "eng eng des"
              "ops fin sal"
              "gen gen gen"
            `,
          }}
        >
          {rooms.map((room) => {
            const roomEmployees = employeesByRoom[room.id];
            const roomAgents = agentsByRoom[room.id];
            const occupants = roomEmployees.length + roomAgents.length;
            const hasActivity = roomAgents.some((a) => a.status === "working");

            return (
              <button
                key={room.id}
                onClick={() => setSelectedRoom(room.id)}
                className="
                  relative text-left rounded-2xl border p-5
                  transition-all duration-300 ease-out cursor-pointer
                  border-[oklch(1_0_0_/_0.06)] bg-[oklch(1_0_0_/_0.02)]
                  hover:border-[oklch(1_0_0_/_0.12)] hover:bg-[oklch(1_0_0_/_0.04)]
                  hover:translate-y-[-1px] hover:shadow-lg
                  group
                "
                style={{ gridArea: room.gridArea }}
              >
                {/* Room accent line */}
                <div
                  className="absolute top-0 left-5 right-5 h-[2px] rounded-b-full opacity-40 group-hover:opacity-70 transition-opacity"
                  style={{ backgroundColor: room.color }}
                />

                {/* Activity indicator */}
                {hasActivity && (
                  <div className="absolute top-3 right-3">
                    <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  </div>
                )}

                <div className="mb-3">
                  <div
                    className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-xs font-bold mb-2 opacity-60"
                    style={{ backgroundColor: `${room.color} / 0.15)`.replace(")", ""), color: room.color }}
                  >
                    {room.icon}
                  </div>
                  <div className="font-medium text-sm text-foreground">{room.label}</div>
                  <div className="text-[11px] text-muted-foreground/40 mt-0.5">{room.description}</div>
                </div>

                {/* Occupant dots */}
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {roomAgents.map((a) => (
                    <div
                      key={a.id}
                      className={`
                        h-6 w-6 rounded-md flex items-center justify-center text-[9px] font-bold
                        ${a.status === "working" ? "ring-1 ring-emerald-500/40" : ""}
                      `}
                      style={{
                        backgroundColor: `color-mix(in oklch, ${room.color} 20%, transparent)`,
                        color: room.color,
                      }}
                      title={`${a.name} (${a.role})`}
                    >
                      A
                    </div>
                  ))}
                  {roomEmployees.map((emp) => (
                    <div
                      key={emp.subdomain}
                      className="relative h-6 w-6 rounded-full flex items-center justify-center text-[9px] font-bold bg-[oklch(1_0_0_/_0.08)] text-foreground/60"
                      title={`${emp.subdomain.split(".")[0]} — ${emp.role}`}
                    >
                      {emp.subdomain[0].toUpperCase()}
                      <div className={`absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 rounded-full ${emp.status === "active" ? "bg-emerald-500" : emp.status === "suspended" ? "bg-amber-500" : "bg-zinc-500"}`} />
                    </div>
                  ))}
                  {occupants === 0 && (
                    <span className="text-[10px] text-muted-foreground/20">empty</span>
                  )}
                </div>

                {/* Count badge */}
                {occupants > 0 && (
                  <div className="absolute bottom-3 right-3 text-[10px] text-muted-foreground/30 font-mono">
                    {occupants}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        /* Zoomed room view */
        <RoomDetail
          room={selectedRoomData!}
          employees={employeesByRoom[selectedRoom]}
          agents={agentsByRoom[selectedRoom]}
          selectedPerson={selectedPerson}
          onSelectPerson={setSelectedPerson}
          orgDomain={orgDomain}
        />
      )}
    </div>
  );
}

// ─── Room Detail (zoomed in) ─────────────────────────────────

function RoomDetail({
  room,
  employees,
  agents,
  selectedPerson,
  onSelectPerson,
  orgDomain,
}: {
  room: Room;
  employees: Employee[];
  agents: OfficerAgent[];
  selectedPerson: string | null;
  onSelectPerson: (id: string | null) => void;
  orgDomain: string;
}) {
  const sendSignal = useSendSignal();
  const selectedEmployee = employees.find((e) => e.subdomain === selectedPerson);
  const selectedAgent = agents.find((a) => a.id === selectedPerson);

  return (
    <div className="animate-scale-in">
      {/* Room header */}
      <div className="flex items-center gap-3 mb-6">
        <div
          className="h-10 w-10 rounded-xl flex items-center justify-center text-sm font-bold"
          style={{
            backgroundColor: `color-mix(in oklch, ${room.color} 15%, transparent)`,
            color: room.color,
          }}
        >
          {room.icon}
        </div>
        <div>
          <div className="font-medium text-foreground">{room.label}</div>
          <div className="text-xs text-muted-foreground/40">{room.description}</div>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_1fr] gap-6">
        {/* Left: people grid */}
        <div className="space-y-4">
          {/* Agents in this room */}
          {agents.length > 0 && (
            <div>
              <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground/30 mb-2">Agents</div>
              <div className="space-y-1.5">
                {agents.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => onSelectPerson(selectedPerson === a.id ? null : a.id)}
                    className={`
                      w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left
                      transition-all duration-200
                      ${selectedPerson === a.id
                        ? "bg-[oklch(1_0_0_/_0.08)] border border-[oklch(1_0_0_/_0.12)]"
                        : "hover:bg-[oklch(1_0_0_/_0.04)] border border-transparent"
                      }
                    `}
                  >
                    <div
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0"
                      style={{
                        backgroundColor: `color-mix(in oklch, ${room.color} 20%, transparent)`,
                        color: room.color,
                      }}
                    >
                      A
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">{a.name}</div>
                      <div className="text-[11px] text-muted-foreground/40">{a.role}</div>
                    </div>
                    <div className="ml-auto">
                      <div className={`h-2 w-2 rounded-full ${a.status === "working" ? "bg-emerald-500 animate-pulse" : "bg-zinc-600"}`} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Employees in this room */}
          <div>
            <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground/30 mb-2">
              Team ({employees.length})
            </div>
            {employees.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground/20 text-xs">
                No one assigned to this room yet
              </div>
            ) : (
              <div className="space-y-1.5">
                {employees.map((emp) => {
                  const label = emp.subdomain.split(".")[0];
                  const isSelected = selectedPerson === emp.subdomain;
                  return (
                    <button
                      key={emp.subdomain}
                      onClick={() => onSelectPerson(isSelected ? null : emp.subdomain)}
                      className={`
                        w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left
                        transition-all duration-200
                        ${isSelected
                          ? "bg-[oklch(1_0_0_/_0.08)] border border-[oklch(1_0_0_/_0.12)]"
                          : "hover:bg-[oklch(1_0_0_/_0.04)] border border-transparent"
                        }
                      `}
                    >
                      <div className="relative h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold bg-[oklch(1_0_0_/_0.08)] text-foreground/60 shrink-0">
                        {label[0].toUpperCase()}
                        <div className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-background ${emp.status === "active" ? "bg-emerald-500" : emp.status === "suspended" ? "bg-amber-500" : "bg-zinc-500"}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-foreground">
                          <span className="font-mono">{label}</span>
                          <span className="text-muted-foreground/30 font-mono">.{emp.subdomain.split(".").slice(1).join(".")}</span>
                        </div>
                        <div className="text-[11px] text-muted-foreground/40">{emp.role}</div>
                      </div>
                      <div className="ml-auto font-mono text-xs text-muted-foreground/40">
                        ${emp.payRate.toLocaleString()}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Add employee to this room */}
          <div className="pt-2">
            <AddEmployeeForm orgDomain={orgDomain} />
          </div>
        </div>

        {/* Right: detail panel */}
        <div className="rounded-2xl border border-[oklch(1_0_0_/_0.06)] bg-[oklch(1_0_0_/_0.02)] p-5 min-h-[300px]">
          {selectedEmployee ? (
            <EmployeeDetail employee={selectedEmployee} roomColor={room.color} sendSignal={sendSignal} />
          ) : selectedAgent ? (
            <AgentDetail agent={selectedAgent} roomColor={room.color} />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground/20 text-sm">
              Select a person to view details
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Employee Detail Panel ───────────────────────────────────

function EmployeeDetail({
  employee,
  roomColor,
  sendSignal,
}: {
  employee: Employee;
  roomColor: string;
  sendSignal: ReturnType<typeof useSendSignal>;
}) {
  const label = employee.subdomain.split(".")[0];

  const handleSignal = (type: string) => {
    sendSignal.mutate({
      targetSubdomain: employee.subdomain,
      type,
      data: type === "work_completion" ? { hoursLogged: 8, description: "Manual trigger" } : type === "time_based" ? { period: "monthly" } : {},
    });
  };

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-full flex items-center justify-center text-lg font-bold bg-[oklch(1_0_0_/_0.08)] text-foreground/60">
          {label[0].toUpperCase()}
        </div>
        <div>
          <div className="font-mono text-lg font-semibold">{label}</div>
          <div className="text-xs text-muted-foreground/40">{employee.role} &middot; {employee.type}</div>
        </div>
        <div className="ml-auto">
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium ${employee.status === "active" ? "bg-emerald-500/10 text-emerald-400" : employee.status === "suspended" ? "bg-amber-500/10 text-amber-400" : "bg-zinc-500/10 text-zinc-400"}`}>
            <div className={`h-1.5 w-1.5 rounded-full ${employee.status === "active" ? "bg-emerald-500" : employee.status === "suspended" ? "bg-amber-500" : "bg-zinc-500"}`} />
            {employee.status}
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground/40 mb-1">Pay Rate</div>
          <div className="font-mono text-base font-semibold">
            ${employee.payRate.toLocaleString()}
            <span className="text-muted-foreground/40 text-xs">/{employee.payStructure === "hourly" ? "hr" : employee.payStructure === "monthly" ? "mo" : "ms"}</span>
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground/40 mb-1">Total Paid</div>
          <div className="font-mono text-base font-semibold">${employee.totalPaid.toLocaleString()}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground/40 mb-1">Jurisdiction</div>
          <div className="text-sm">{employee.jurisdiction}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground/40 mb-1">Since</div>
          <div className="text-sm">{employee.startDate}</div>
        </div>
      </div>

      {/* Last payment */}
      {employee.lastPaymentAmount && (
        <div className="rounded-xl bg-[oklch(1_0_0_/_0.04)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground/40 mb-1">Last Payment</div>
          <div className="flex items-center justify-between">
            <span className="font-mono text-sm">${employee.lastPaymentAmount.toLocaleString()}</span>
            <span className="text-xs text-muted-foreground/30">{employee.lastPaymentDate}</span>
          </div>
        </div>
      )}

      {/* Wallet */}
      <div>
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground/40 mb-1">Wallet</div>
        <div className="font-mono text-xs text-muted-foreground/50">
          {employee.address}
        </div>
      </div>

      {/* Signal triggers */}
      <div className="flex gap-2 pt-1">
        {["work_completion", "time_based", "financial"].map((type) => (
          <button
            key={type}
            onClick={() => handleSignal(type)}
            disabled={sendSignal.isPending}
            className="
              px-3 py-1.5 rounded-lg text-[11px] font-medium
              bg-[oklch(1_0_0_/_0.06)] text-muted-foreground
              hover:text-foreground transition-all duration-200
              disabled:opacity-40
            "
            style={{
              ["--hover-bg" as string]: `color-mix(in oklch, ${roomColor} 15%, transparent)`,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = `color-mix(in oklch, ${roomColor} 15%, transparent)`)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "")}
          >
            {type === "work_completion" ? "Work Signal" : type === "time_based" ? "Pay Cycle" : "Financial"}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Agent Detail Panel ──────────────────────────────────────

function AgentDetail({ agent, roomColor }: { agent: OfficerAgent; roomColor: string }) {
  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center gap-3">
        <div
          className="h-12 w-12 rounded-xl flex items-center justify-center text-base font-bold"
          style={{
            backgroundColor: `color-mix(in oklch, ${roomColor} 15%, transparent)`,
            color: roomColor,
          }}
        >
          A
        </div>
        <div>
          <div className="text-lg font-semibold">{agent.name}</div>
          <div className="text-xs text-muted-foreground/40">{agent.role}</div>
        </div>
        <div className="ml-auto">
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium ${agent.status === "working" ? "bg-emerald-500/10 text-emerald-400" : "bg-zinc-500/10 text-zinc-400"}`}>
            <div className={`h-1.5 w-1.5 rounded-full ${agent.status === "working" ? "bg-emerald-500 animate-pulse" : "bg-zinc-500"}`} />
            {agent.status}
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-[oklch(1_0_0_/_0.04)] p-4">
        <div className="text-xs text-muted-foreground/50 leading-relaxed">
          {agent.role === "HR Officer" && "Monitors team composition, onboarding status, and workforce signals. Flags anomalies in employee activity."}
          {agent.role === "Compliance" && "Reviews payment thresholds, jurisdiction requirements, and regulatory flags before execution."}
          {agent.role === "Finance" && "Oversees treasury balance, payment execution, and budget runway calculations."}
          {agent.role === "Researcher" && "Analyzes signals, patterns, and data to inform agent decisions and escalations."}
          {agent.role === "Tech Lead" && "Coordinates engineering signals, code-based work completion, and deployment triggers."}
          {agent.role === "Design Lead" && "Manages design deliverable signals and milestone-based compensation tracking."}
          {agent.role === "Growth" && "Tracks business development signals and performance-based payment triggers."}
          {agent.role === "Overseer" && "General-purpose agent monitoring organizational health and cross-functional coordination."}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground/40 mb-1">Type</div>
          <div className="text-sm">Autonomous Agent</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground/40 mb-1">Scope</div>
          <div className="text-sm capitalize">{agent.roomId.replace("_", " ")}</div>
        </div>
      </div>
    </div>
  );
}

export { mapAgentsToOfficers };
export type { OfficerAgent };
