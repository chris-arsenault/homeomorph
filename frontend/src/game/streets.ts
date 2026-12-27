import { encounters } from "../content/encounters";
import { openInRound, type Street } from "../content/streets";
import { alive, key, neighbors, open, same, setTile, tileAt, unitAt } from "./board";
import { complete } from "./objectives";
import type { Battle, Objective, Unit } from "./types";

export const streetsOf = (battle: Battle) => encounters[battle.mission].streets;

/** A person standing in a plate street keeps it open. A timetable waits for nobody. */
export function streetOpen(battle: Battle, street: Street, round = battle.round) {
  if (street.kind === "timed") return openInRound(street, round);
  return [street.gate, ...street.plates].some((point) => unitAt(battle, point));
}

/** A closing crossing puts people back on the near bank. It never carries them across. */
function stepAside(battle: Battle, unit: Unit) {
  const [point] = neighbors(unit.position)
    .filter((tile) => open(battle, tile))
    .sort((a, b) => a.x - b.x);
  if (!point) return false;
  unit.position = point;
  battle.log.push(`${unit.name} steps back to ${key(point)} as the street closes.`);
  return true;
}

export function syncStreets(battle: Battle) {
  for (const street of streetsOf(battle)?.streets ?? []) {
    const isOpen = streetOpen(battle, street);
    const occupant = unitAt(battle, street.gate);
    if (!isOpen && occupant && !stepAside(battle, occupant)) continue;
    const tile = isOpen ? "+" : "#";
    if (tileAt(battle, street.gate) !== tile) setTile(battle, street.gate, tile);
  }
}

/** A family joins the worker who visits. One worker can lead one family. */
export function visit(battle: Battle, task: Objective, actor: Unit) {
  const streets = streetsOf(battle);
  if (streets?.families.includes(task.id)) {
    if (actor.leading) throw new Error(`${actor.name} is already leading a family.`);
    actor.leading = true;
    actor.movement = streets.pace[1];
  }
  task.progress = task.needed;
  return `${task.name}: complete.`;
}

export function gathered(battle: Battle) {
  const meeting = streetsOf(battle)?.meeting ?? [];
  return battle.units.filter(
    (unit) => alive(unit) && meeting.some((point) => same(point, unit.position))
  );
}

export function walkFinished(battle: Battle) {
  return battle.objectives.every(complete) && gathered(battle).length === battle.units.length;
}
