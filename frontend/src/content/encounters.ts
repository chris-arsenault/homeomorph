import type { Point, TaskDefinition } from "./types";
import boards from "./boards.json";

export interface Encounter {
  map: keyof typeof boards.maps;
  tasks: TaskDefinition[];
  enemies: { id: string; position: Point; cast: string | null }[];
  enemyArrival: { after: string; trigger: string } | null;
  shiftRound: number;
  deadline: number;
  hold: { task: string; label: string } | null;
  reinforcement: string | null;
}

function task(id: string, x: number, y: number, needed = 1, optional = false): TaskDefinition {
  return { id, position: { x, y }, needed, optional };
}

function post(id: string, x: number, y: number, cast: string | null = null) {
  return { id, position: { x, y }, cast };
}

export const encounters: readonly Encounter[] = [
  {
    hold: null,
    map: "depot",
    tasks: [task("west", 3, 2), task("north", 8, 2), task("residents", 9, 6)],
    enemies: [post("retrieval-officer", 6, 2), post("retrieval-officer", 8, 3)],
    enemyArrival: { after: "west", trigger: "officers" },
    shiftRound: 2,
    deadline: 0,
    reinforcement: null,
  },
  {
    hold: null,
    map: "receiving",
    tasks: [
      task("survey", 4, 2),
      task("anchor", 9, 2),
      task("exit", 9, 6),
      task("equipment", 7, 7, 1, true),
    ],
    enemies: [post("retrieval-officer", 6, 3), post("brace-carrier", 8, 5)],
    enemyArrival: null,
    shiftRound: 2,
    deadline: 7,
    reinforcement: null,
  },
  {
    hold: null,
    map: "receiving",
    tasks: [task("keys", 9, 2), task("route", 9, 6, 3), task("detained", 7, 1, 2, true)],
    enemies: [
      post("retrieval-officer", 6, 6),
      post("brace-carrier", 7, 6),
      post("retrieval-officer", 6, 2),
      post("departure-auxiliary", 9, 1, "davi-senn"),
    ],
    enemyArrival: null,
    shiftRound: 3,
    deadline: 7,
    reinforcement: "retrieval-officer",
  },
  {
    map: "civic",
    tasks: [
      task("house-a", 4, 1),
      task("house-b", 9, 3, 2),
      task("house-c", 9, 7, 2),
      task("medic", 6, 6, 2, true),
    ],
    enemies: [
      post("restraint-drone", 4, 5),
      post("retrieval-officer", 6, 3),
      post("brace-carrier", 7, 3),
      post("retrieval-officer", 8, 7),
    ],
    enemyArrival: null,
    shiftRound: 3,
    deadline: 6,
    hold: { task: "house-c", label: "Kitchen line" },
    reinforcement: "restraint-drone",
  },
  {
    hold: null,
    map: "orchard",
    tasks: [
      task("gather", 4, 2),
      task("crossing", 7, 4),
      task("transport", 10, 6),
      task("guide", 8, 1),
    ],
    enemies: [],
    enemyArrival: null,
    shiftRound: 0,
    deadline: 0,
    reinforcement: null,
  },
  {
    hold: null,
    map: "works",
    tasks: [
      task("record-a", 8, 1, 2),
      task("record-b", 9, 6, 2),
      task("transmit", 10, 4, 3),
      task("privacy", 6, 7, 2, true),
    ],
    enemies: [
      post("surveyor", 4, 1),
      post("field-coordinator", 9, 4),
      post("retrieval-officer", 6, 4),
      post("surveyor", 10, 6),
      post("restraint-drone", 8, 4),
    ],
    enemyArrival: null,
    shiftRound: 3,
    deadline: 7,
    reinforcement: "retrieval-officer",
  },
  {
    hold: null,
    map: "works",
    tasks: [
      task("relay-a", 8, 1, 3),
      task("relay-b", 10, 4, 3),
      task("relay-c", 8, 7, 3),
      task("vale", 6, 6, 2, true),
    ],
    enemies: [
      post("lock-engineer", 9, 3),
      post("linebreaker-rig", 6, 4),
      post("retrieval-officer", 4, 6),
      post("brace-carrier", 7, 2),
      post("retrieval-officer", 8, 2),
      post("restraint-drone", 6, 7),
    ],
    enemyArrival: null,
    shiftRound: 4,
    deadline: 7,
    reinforcement: "lock-engineer",
  },
  {
    map: "civic",
    hold: { task: "relay-c", label: "Ferries across" },
    tasks: [
      task("relay-a", 4, 1),
      task("relay-b", 9, 3),
      task("relay-c", 9, 7, 3),
      task("witness", 6, 6, 2, true),
    ],
    enemies: [
      post("field-coordinator", 4, 4),
      post("retrieval-officer", 4, 3),
      post("brace-carrier", 6, 4),
      post("departure-auxiliary", 7, 7),
      post("retrieval-officer", 8, 3),
      post("restraint-drone", 7, 6),
    ],
    enemyArrival: null,
    shiftRound: 3,
    deadline: 7,
    reinforcement: "retrieval-officer",
  },
  {
    hold: null,
    map: "anchor",
    tasks: [
      task("anchor-a", 4, 1, 3),
      task("anchor-b", 9, 2, 3),
      task("anchor-c", 8, 7, 3),
      task("renn", 10, 4, 3),
      task("passage", 10, 7),
    ],
    enemies: [
      post("surveyor", 4, 4),
      post("retrieval-officer", 4, 6),
      post("field-coordinator", 6, 3),
      post("linebreaker-rig", 6, 4),
      post("lock-engineer", 9, 4),
      post("lock-engineer", 7, 7),
    ],
    enemyArrival: null,
    shiftRound: 3,
    deadline: 8,
    reinforcement: "retrieval-officer",
  },
  {
    hold: null,
    map: "depot",
    tasks: [
      task("mara", 4, 1),
      task("iven", 8, 1),
      task("sela", 9, 4),
      task("tarn", 8, 7),
      task("nera", 4, 7),
    ],
    enemies: [],
    enemyArrival: null,
    shiftRound: 0,
    deadline: 0,
    reinforcement: null,
  },
];

export const deploymentPoints: readonly Point[] = boards.crew;

export function mapTiles(mission: number): string[] {
  const { map, shiftRound } = encounters[mission];
  const tiles = [...boards.maps[map]];
  if (shiftRound > 0) tiles[1] = tiles[1].slice(0, 5) + "#" + tiles[1].slice(6);
  if (mission === 6) tiles[7] = tiles[7].slice(0, 5) + "." + tiles[7].slice(6);
  return tiles;
}
