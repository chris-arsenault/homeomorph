import type { CharacterDefinition } from "./types";

export const characters = [
  {
    id: "mara",
    name: "Mara Ell",
    role: "Turn captain",
    combatIdentity: "Anchors positions and transfers actions between allies.",
    arc: "Returns to the cut she made as an apprentice and finds her mother alive.",
    branches: ["Anchor", "Coordinator"],
  },
  {
    id: "iven",
    name: "Iven Ro",
    role: "Route-reader",
    combatIdentity: "Reveals routes, marks targets, and moves through shifting space.",
    arc: "Finds the sibling he thought had left him behind.",
    branches: ["Pathfinder", "Opportunist"],
  },
  {
    id: "sela",
    name: "Sela Om",
    role: "Medic and civic liaison",
    combatIdentity: "Restores allies, clears conditions, and creates surrender openings.",
    arc: "Makes a place on the boats for people with nowhere safe to run.",
    branches: ["Triage", "Advocate"],
  },
  {
    id: "tarn",
    name: "Tarn Vey",
    role: "Structure technician",
    combatIdentity: "Builds cover, opens routes, and disables stabilizer machinery.",
    arc: "Puts his own street on the hook to bring another one home.",
    branches: ["Builder", "Breaker"],
  },
  {
    id: "nera",
    name: "Nera Quill",
    role: "Retrieval officer",
    combatIdentity: "Redirects enemy intents and disrupts Safekeeping command.",
    arc: "Turns against her own gun deck to catch a falling district.",
    branches: ["Interdictor", "Defector"],
  },
] as const satisfies readonly CharacterDefinition[];
