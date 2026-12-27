import { encounters, thresholdOf } from "../content/encounters";
import { isWalk } from "../content/levels";
import { alive, clear, neighbors, open, same, setTile } from "./board";
import { declareIntents, resolveEnemy } from "./intents";
import { complete, destroyed, primaries, roundObjectives } from "./objectives";
import { syncStreets, walkFinished } from "./streets";
import type { Battle, Difficulty, Point } from "./types";
import { arrive, callPatrol, callWaves, settle, syncTargets } from "./waves";

export function checkOutcome(battle: Battle, difficulty: Difficulty): void {
  syncTargets(battle);
  if (!battle.units.some((unit) => unit.side === "crew" && alive(unit))) battle.outcome = "lost";
  else if (battle.pressure >= difficulty.pressureLimit || destroyed(battle))
    battle.outcome = "lost";
  else if (isWalk(battle.mission) ? walkFinished(battle) : primaries(battle).every(complete))
    battle.outcome = "won";
}

export function shiftPoint(battle: Battle): Point {
  return thresholdOf(battle.mission);
}

export function displacement(battle: Battle): Point | null {
  const point = shiftPoint(battle);
  const occupant = battle.units.find((unit) => alive(unit) && same(unit.position, point));
  if (!occupant || occupant.conditions.includes("braced")) return null;
  return neighbors(point).find((tile) => open(battle, tile)) ?? null;
}

function applyShift(battle: Battle): void {
  const point = shiftPoint(battle);
  const occupant = battle.units.find((unit) => alive(unit) && same(unit.position, point));
  const destination = displacement(battle);
  setTile(battle, encounters[battle.mission].passage, ".");
  if (occupant && !destination) {
    battle.log.push(
      "The threshold remains open around the braced or blocked unit. The upper route opens."
    );
  } else {
    if (occupant && destination) occupant.position = destination;
    setTile(battle, point, "#");
    const moved = occupant ? ` ${occupant.name} moves to the previewed safe tile.` : "";
    battle.log.push(
      `The Long Turn closes ${point.x},${point.y} and opens the upper passage.${moved}`
    );
  }
  battle.shifted = true;
}

function moveStreets(battle: Battle) {
  const { shiftRound, returnRound } = encounters[battle.mission];
  if (!battle.shifted && shiftRound > 0 && battle.round >= shiftRound) applyShift(battle);
  if (returnRound > 0 && battle.round === returnRound) {
    setTile(battle, shiftPoint(battle), "+");
    battle.log.push("The second Turn reconnects the central threshold.");
  }
  syncStreets(battle);
}

function newRound(battle: Battle, difficulty: Difficulty): void {
  battle.round += 1;
  moveStreets(battle);
  arrive(battle, difficulty);
  battle.units.forEach((unit) => {
    unit.ready = alive(unit);
  });
  spotlight(battle);
  declareIntents(battle);
  battle.log.push(
    battle.intents.length
      ? `Round ${battle.round}. All enemy intents declared.`
      : `Round ${battle.round}. Choose a ready crew member.`
  );
  checkOutcome(battle, difficulty);
}

/** The beacon crew light up the opponent nearest to them each round. */
function spotlight(battle: Battle) {
  const beacon = encounters[battle.mission].tasks.find((task) => task.reward === "spotlight");
  const done = battle.objectives.some((task) => task.id === beacon?.id && complete(task));
  if (!beacon || !done) return;
  const range = ({ position: p }: { position: Point }) =>
    Math.abs(p.x - beacon.position.x) + Math.abs(p.y - beacon.position.y);
  const [target] = battle.units
    .filter((unit) => unit.side === "enemy" && alive(unit))
    .sort((a, b) => range(a) - range(b));
  if (!target || target.conditions.includes("marked")) return;
  target.conditions.push("marked");
  battle.log.push(`The beacon crew light up ${target.name}. Marked.`);
}

function resolveRemaining(battle: Battle, difficulty: Difficulty) {
  const next = () =>
    battle.units.find((unit) => unit.side === "enemy" && alive(unit) && unit.ready);
  for (let enemy = next(); enemy; enemy = next()) {
    resolveEnemy(battle, enemy);
    checkOutcome(battle, difficulty);
    if (battle.outcome !== "playing") return;
  }
}

export function endActivation(battle: Battle, difficulty: Difficulty): void {
  const actor = battle.units.find((unit) => unit.id === battle.activeId);
  if (!actor) throw new Error("Choose a ready crew member first.");
  actor.ready = false;
  clear(actor, "jammed");
  battle.activeId = null;
  battle.ap = 0;
  const enemy = battle.units.find((unit) => unit.side === "enemy" && alive(unit) && unit.ready);
  if (enemy) resolveEnemy(battle, enemy);
  checkOutcome(battle, difficulty);
  if (battle.outcome !== "playing") return;
  if (battle.units.some((unit) => unit.side === "crew" && alive(unit) && unit.ready)) return;
  resolveRemaining(battle, difficulty);
  if (battle.outcome !== "playing") return;
  const before = structuredClone(battle);
  roundObjectives(battle);
  checkOutcome(battle, difficulty);
  // Call these waves before the round advances so they arrive when the forecast says.
  callWaves(before, battle, difficulty);
  if (!isWalk(battle.mission)) {
    callPatrol(battle, difficulty);
    settle(battle, difficulty);
  }
  if (battle.outcome === "playing" && ferryLeft(battle)) battle.outcome = "lost";
  if (battle.outcome === "playing") newRound(battle, difficulty);
}

function ferryLeft(battle: Battle) {
  const { deadline } = encounters[battle.mission];
  return deadline > 0 && battle.round >= deadline;
}
