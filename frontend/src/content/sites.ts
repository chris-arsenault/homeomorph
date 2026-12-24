import { encounters, mapTiles } from "./encounters";
import type { Point } from "./types";

export interface Site {
  id: string;
  position: Point;
}
// Only mark ordinary floor away from spawns, shifting thresholds and tasks.
export function sites(mission: number): Site[] {
  const map = mapTiles(mission);
  const { tasks, enemies } = encounters[mission];
  const occupied = [...tasks, ...enemies];
  const floor = map.flatMap((row, y) =>
    [...row].flatMap((tile, x) =>
      tile === "." &&
      x >= 3 &&
      x <= 8 &&
      x !== 5 &&
      y > 1 &&
      y < 7 &&
      !occupied.some(({ position: p }) => p.x === x && p.y === y)
        ? [{ x, y }]
        : []
    )
  );
  const result = [{ id: "field", position: floor[floor.length - 1] }];
  if (mission === 0) result.unshift({ id: "notice", position: floor[0] });
  return result;
}
