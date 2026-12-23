import type { EnemyDefinition } from "./types";

export const enemies = [
  {
    id: "retrieval-officer",
    name: "Retrieval officer",
    kind: "human",
    purpose: "Baseline movement and restraint.",
    intent: "A damaging hit marks the target.",
    counterplay:
      "Guard or cover absorbs one damage each. Marked adds one to the next strike. Sela can clear it with Treat.",
  },
  {
    id: "brace-carrier",
    name: "Brace carrier",
    kind: "human",
    purpose: "Mobile protection for a team.",
    intent: "Grant cover to adjacent allies.",
    counterplay:
      "The carrier shields adjacent allies for one damage. Draw the officer away, or hit the carrier with Tarn’s Tool Strike.",
  },
  {
    id: "lock-engineer",
    name: "Lock engineer",
    kind: "human",
    purpose: "Alters routes and operates stabilizers.",
    intent: "Channel one lock pressure.",
    counterplay:
      "Jam the engineer or put them out of action before they channel. Each point of objective work removes one pressure.",
  },
  {
    id: "surveyor",
    name: "Surveyor",
    kind: "human",
    purpose: "Long-range information pressure.",
    intent: "Aim at a fixed tile.",
    counterplay:
      "The surveyor aims at one tile. Move the target even one step and the shot becomes Guard.",
  },
  {
    id: "restraint-drone",
    name: "Restraint drone",
    kind: "drone",
    purpose: "Fast suppression and pursuit.",
    intent: "Tether a visible target.",
    counterplay:
      "A tether restricts movement to one tile. Assist the target or deal any damage to the drone.",
  },
  {
    id: "linebreaker-rig",
    name: "Linebreaker rig",
    kind: "rig",
    purpose: "Slow, heavy objective pressure.",
    intent: "Close to melee distance, then expose armor.",
    counterplay:
      "Step out of reach. Once the rig completes its plan, its next attacker ignores its armor.",
  },
  {
    id: "field-coordinator",
    name: "Field coordinator",
    kind: "human",
    purpose: "Elite support and reinforcement control.",
    intent: "Add one power to allies within two tiles.",
    counterplay:
      "Allies within two tiles gain one power. Jam the coordinator, separate the attackers or use Nera’s Return Order.",
  },
  {
    id: "departure-auxiliary",
    name: "Departure auxiliary",
    kind: "human",
    purpose: "Local guidance for the expedition.",
    intent: "Prioritize targets at unfinished objectives.",
    counterplay:
      "Auxiliaries pursue workers at unfinished stops. Cover the worker or draw the auxiliary away, then let Sela call for surrender.",
  },
] as const satisfies readonly EnemyDefinition[];
