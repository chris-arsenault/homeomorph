import type { Assignment, Point, Post, TaskDefinition, Wave } from "./types";
import type { Streets } from "./streets";
import boards from "./boards.json";
import { actOne } from "./missions/actOne";
import { actTwo } from "./missions/actTwo";
import { actThree } from "./missions/actThree";

export interface Encounter {
  /** District the fight is set in. It decides the art and the default board. */
  map: keyof typeof boards.maps;
  /** A larger board built for this fight alone. */
  layout: keyof typeof boards.layouts | null;
  /** Upper passage, closed until the first shift. */
  passage: Point;
  tasks: TaskDefinition[];
  enemies: Post[];
  waves: Wave[];
  shiftRound: number;
  /** Round when the first shift is undone. */
  returnRound: number;
  /** Last round of the ferry timetable. Tactical missions leave this at zero. */
  deadline: number;
  streets: Streets | null;
}

export const encounters: readonly Encounter[] = [...actOne, ...actTwo, ...actThree];

export type { Assignment, Point, Post, TaskDefinition, Wave };
export const deploymentPoints: readonly Point[] = boards.crew;

export function mapTiles(mission: number): string[] {
  const { map, layout, passage, shiftRound, streets } = encounters[mission];
  if (streets) return [...streets.tiles];
  const tiles = [...(layout ? boards.layouts[layout] : boards.maps[map])];
  const { x, y } = passage;
  if (shiftRound > 0) tiles[y] = tiles[y].slice(0, x) + "#" + tiles[y].slice(x + 1);
  return tiles;
}

/** The threshold a shift closes. Each board marks exactly one. */
export function thresholdOf(mission: number): Point {
  const tiles = mapTiles(mission);
  const y = tiles.findIndex((row) => row.includes("+"));
  return { x: tiles[y].indexOf("+"), y };
}

export function taskOf(mission: number, id: string): TaskDefinition {
  return encounters[mission].tasks.find((task) => task.id === id)!;
}
