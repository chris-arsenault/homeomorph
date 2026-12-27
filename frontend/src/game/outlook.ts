import { actionCost, objectiveSummary, transition } from "./actions";
import { alive, key, same } from "./board";
import { getAbility, isPassive } from "./abilityCatalog";
import type { Action, Battle, Difficulty, Unit } from "./types";

function crewChange(unit: Unit, result: Unit): string {
  const changes: string[] = [];
  if (unit.vitality !== result.vitality) changes.push(`${unit.vitality} → ${result.vitality} HP`);
  if (!alive(result)) changes.push("incapacitated");
  else
    changes.push(...result.conditions.filter((condition) => !unit.conditions.includes(condition)));
  if (!same(unit.position, result.position)) changes.push(`to ${key(result.position)}`);
  return changes.length ? `${unit.name} · ${changes.join(", ")}` : "";
}

// Resolve the actual end command on a copy, including surplus enemies and the round boundary.
export function endOutlook(battle: Battle, difficulty: Difficulty) {
  const { state: after } = transition(battle, { type: "end" }, difficulty);
  const changes = battle.units.flatMap((unit, i) => {
    if (unit.side !== "crew" || !alive(unit)) return [];
    const change = crewChange(unit, after.units[i]);
    return change ? [change] : [];
  });
  after.objectives.forEach((task, i) => {
    const old = battle.objectives[i];
    if (task.progress !== old.progress)
      changes.push(`${task.name} · ${task.progress}/${task.needed}`);
    if (task.integrity < old.integrity)
      changes.push(`${task.name} · ${old.integrity} → ${task.integrity} integrity`);
    if (task.failed && !old.failed) changes.push(`${task.name} · lost`);
  });
  if (battle.pressure !== after.pressure)
    changes.push(`Lock pressure rises to ${after.pressure}/${difficulty.pressureLimit}`);
  if (after.outcome === "lost") changes.push(objectiveSummary(after));
  else if (after.outcome === "won") changes.push("Mission complete");
  else if (after.round !== battle.round) changes.push(roundChange(battle, after));
  return { changes, outcome: after.outcome };
}

function roundChange(before: Battle, after: Battle) {
  const events = [`Round ${after.round} begins`];
  if (before.tiles.join("") !== after.tiles.join("")) events.push("routes shift");
  const arrived = after.units.filter((unit) => !before.units.some((old) => old.id === unit.id));
  if (arrived.length) events.push(`${arrived.map((unit) => unit.name).join(", ")} arrive`);
  return events.join(" · ");
}

// A zero-cost skill can require a prior strike or already be used. Test actual targets.
export function freeOrder(battle: Battle, difficulty: Difficulty): Action | null {
  const actor = battle.units.find((unit) => unit.id === battle.activeId);
  if (!actor || battle.ap > 0 || battle.outcome !== "playing") return null;
  const actions: Action[] = ["interact", "skill1", "skill2", "skill3"];
  for (const action of actions) {
    const item = getAbility(actor, action);
    if (actionCost(actor, action) !== 0 || (item && isPassive(item))) continue;
    const targets =
      action === "interact"
        ? battle.objectives.map((task) => task.position)
        : battle.tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y })));
    if (
      targets.some(
        (target) => transition(battle, { type: "act", action, target }, difficulty).legal
      )
    )
      return action;
  }
  return null;
}
