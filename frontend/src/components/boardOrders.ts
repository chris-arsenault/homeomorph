import { isWalk } from "../content/levels";
import { getAbility, isPassive } from "../game/abilities";
import { actionCost, transition } from "../game/actions";
import { alive, same, unitAt } from "../game/board";
import type { Action, Battle, Command, Difficulty, Point, Unit } from "../game/types";

const basicOrders = [
  ["move", "Move", "Travel through open tiles."],
  ["interact", "Interact", "Work on a marker from this tile or nearby."],
  ["strike", "Strike", "Attack a standing opponent in range and sight."],
  ["assist", "Assist", "Heal an adjacent ally or clear restraint."],
  ["guard", "Guard", "Reduce the next damaging strike by one."],
] as const;

export const abilitySlots = ["core1", "core2", "skill1", "skill2", "skill3"] as const;

type ActionCommand = Extract<Command, { type: "act" }>;

interface OrderContext {
  battle: Battle;
  difficulty: Difficulty;
  actor: Unit;
}

export function unitState(unit: Unit, activeId: Battle["activeId"]) {
  if (unit.surrendered) return "surrendered";
  if (!alive(unit)) return unit.kind === "human" ? "incapacitated" : "disabled";
  if (unit.id === activeId) return "active";
  return unit.ready ? "ready" : "acted";
}

export function defaultOrder(
  { battle, difficulty }: Pick<OrderContext, "battle" | "difficulty">,
  target: Point
): ActionCommand | null {
  const unit = unitAt(battle, target);
  const objective = battle.objectives.find((task) => same(task.position, target));
  if (unit?.side === "enemy" && !isWalk(battle.mission))
    return { type: "act", action: "strike", target };
  if (objective) {
    if (isWalk(battle.mission) && objective.progress === objective.needed) return null;
    const work: ActionCommand = { type: "act", action: "interact", target };
    if (transition(battle, work, difficulty).legal) return work;
  }
  return unit ? null : { type: "act", action: "move", target };
}

export function availableOrders({ battle, difficulty, actor }: OrderContext, target: Point) {
  const walk = isWalk(battle.mission);
  const basic = basicOrders.filter(([id]) => !walk || id === "move" || id === "interact");
  const skills = abilitySlots.flatMap((id): [Action, string, string][] => {
    const ability = getAbility(actor, id);
    if (!ability || isPassive(ability) || (walk && ability.id !== "traverse")) return [];
    return [[id, ability.name, ability.description]];
  });
  return [...basic, ...skills].flatMap(([action, label, description]) => {
    const command: ActionCommand = { type: "act", action, target };
    const preview = transition(battle, command, difficulty);
    return preview.legal
      ? [{ command, label, description, cost: actionCost(actor, action), preview }]
      : [];
  });
}
