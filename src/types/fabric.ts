export interface FabricAgent {
  id: string;
  name: string;
  statusRaw: "idle" | "working";
  spaceId: string;
  type?: string;
  purpose?: string;
  capabilities?: string[];
}

export interface FabricSpace {
  id: string;
  name: string;
  description: string;
  phaseRaw: string;
  agents: FabricAgent[];
}

export interface FabricProjectData {
  projectName: string;
  projectId: string;
  totalAgents: number;
  spaces: FabricSpace[];
}
