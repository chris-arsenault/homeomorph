import { encounters, mapTiles } from "./encounters";
import type { Point } from "./types";

export interface Site {
  id: string;
  position: Point;
}
// Only mark ordinary floor away from spawns, shifting thresholds and tasks.
export function sites(mission: number): Site[] {
  const map = mapTiles(mission);
  const { tasks, enemies, passage } = encounters[mission];
  const plates = encounters[mission].streets?.streets.flatMap((street) =>
    street.kind === "plate" ? street.plates : []
  );
  const occupied = [...tasks, ...enemies, ...(plates ?? []).map((position) => ({ position }))];
  const floor = map.flatMap((row, y) =>
    [...row].flatMap((tile, x) =>
      tile === "." &&
      x >= 3 &&
      x <= row.length - 4 &&
      x !== passage.x &&
      y > 1 &&
      y < map.length - 2 &&
      !occupied.some(({ position: p }) => p.x === x && p.y === y)
        ? [{ x, y }]
        : []
    )
  );
  const result = [{ id: "field", position: floor[floor.length - 1] }];
  if (mission === 0) result.unshift({ id: "notice", position: floor[0] });
  return result;
}
