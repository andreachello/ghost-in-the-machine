import fs from "fs/promises";
import path from "path";
import type { FabricAgent, FabricSpace, FabricProjectData } from "@/types/fabric";

const FABRIC_PROJECT_PATH =
  "/Users/andreachello/Fabric/projects/77cacd7d-6ad4-466b-a0a2-b98bd42a8f1c";

export async function GET() {
  try {
    // Read project metadata
    const projectRaw = await fs.readFile(
      path.join(FABRIC_PROJECT_PATH, "project.json"),
      "utf-8"
    );
    const project = JSON.parse(projectRaw);

    // Read all space files (skip browser-tabs files)
    const spacesDir = path.join(FABRIC_PROJECT_PATH, "spaces");
    const spaceFiles = await fs.readdir(spacesDir);
    const spaces: FabricSpace[] = [];

    for (const file of spaceFiles) {
      if (!file.endsWith(".json") || file.includes("-browser-tabs")) continue;
      const raw = await fs.readFile(path.join(spacesDir, file), "utf-8");
      const space = JSON.parse(raw);
      spaces.push({
        id: space.id,
        name: space.name,
        description: space.description ?? "",
        phaseRaw: space.phaseRaw ?? "implementation",
        agents: [],
      });
    }

    // Read all agents
    const agentsDir = path.join(FABRIC_PROJECT_PATH, "agents");
    const agentDirs = await fs.readdir(agentsDir);

    for (const dir of agentDirs) {
      if (dir === "inbox") continue;
      const agentPath = path.join(agentsDir, dir, "agent.json");
      try {
        const raw = await fs.readFile(agentPath, "utf-8");
        const agent = JSON.parse(raw);
        const fabricAgent: FabricAgent = {
          id: agent.id,
          name: agent.name,
          statusRaw: agent.statusRaw ?? "idle",
          spaceId: agent.spaceId,
          type: agent.type,
          purpose: agent.purpose,
          capabilities: agent.capabilities,
        };

        const space = spaces.find((s) => s.id === fabricAgent.spaceId);
        if (space) {
          space.agents.push(fabricAgent);
        }
      } catch {
        // Skip directories without valid agent.json
      }
    }

    const totalAgents = spaces.reduce((sum, s) => sum + s.agents.length, 0);

    const data: FabricProjectData = {
      projectName: project.name,
      projectId: project.id,
      totalAgents,
      spaces,
    };

    return Response.json(data);
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to read Fabric project" },
      { status: 500 }
    );
  }
}
