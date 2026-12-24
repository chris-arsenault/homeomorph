import type { CharacterDefinition } from "./types";

export const characters = [
  {
    id: "mara",
    combatIdentity: "Anchors positions and transfers actions between allies.",
    branches: ["Anchor", "Coordinator"],
  },
  {
    id: "iven",
    combatIdentity: "Reveals routes, marks targets, and moves through shifting space.",
    branches: ["Pathfinder", "Opportunist"],
  },
  {
    id: "sela",
    combatIdentity: "Restores allies, clears conditions, and creates surrender openings.",
    branches: ["Triage", "Advocate"],
  },
  {
    id: "tarn",
    combatIdentity: "Builds cover, opens routes, and disables stabilizer machinery.",
    branches: ["Builder", "Breaker"],
  },
  {
    id: "nera",
    combatIdentity: "Redirects enemy intents and disrupts Safekeeping command.",
    branches: ["Interdictor", "Defector"],
  },
] as const satisfies readonly CharacterDefinition[];
