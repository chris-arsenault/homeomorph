import type { Battle, Point, Unit } from "./types";
import {
  alive,
  clear,
  condition,
  key,
  distance,
  open,
  pathTo,
  setTile,
  tileAt,
  unitAt,
  visible,
} from "./board";
import { attack, requireReachable, takeDown } from "./attack";
import { complete, contesting, prerequisite, work } from "./objectives";
import { intentBlock } from "./intents";
import { isPassive, type Ability } from "./abilityCatalog";
export { core, selectable, getAbility, isPassive } from "./abilityCatalog";
export type { Ability } from "./abilityCatalog";

interface Context {
  battle: Battle;
  actor: Unit;
  point: Point;
  target: Unit | null;
  item: Ability;
}
type Effect = (context: Context) => string;
function requireTarget(context: Context, side: "ally" | "enemy", range: number): Unit {
  const { actor, target, battle } = context;
  if (!target || !alive(target)) throw new Error("Choose a standing unit.");
  if ((target.side === actor.side) !== (side === "ally")) throw new Error(`Choose an ${side}.`);
  if (
    distance(actor.position, target.position) > range ||
    !visible(battle, actor.position, target.position)
  )
    throw new Error("Target is out of reach or behind a wall.");
  return target;
}

function once(actor: Unit, id: string): void {
  if (actor.used.includes(id)) throw new Error("Already used this mission.");
  actor.used.push(id);
}

function travel({ battle, actor, point, item }: Context): string {
  let range = item.id === "traverse" ? 7 : 5;
  if (actor.conditions.includes("restrained")) range = 1;
  if (item.id === "gone") {
    if (!actor.used.includes("turn-strike") || actor.used.includes("turn-gone"))
      throw new Error("Strike first; use once per activation.");
    actor.used.push("turn-gone");
  }
  if (!pathTo(battle, actor, point, range)?.length)
    throw new Error("Choose a reachable empty tile.");
  actor.position = point;
  actor.moved = true;
  return `${actor.name} moves to ${point.x}, ${point.y}.`;
}

export function restoreAlly(target: Unit, amount: number, remedy: "restrained" | "marked"): string {
  const gain = Math.min(target.maximumVitality - target.vitality, amount);
  const cured = target.conditions.includes(remedy);
  const name = remedy === "restrained" ? "Restrained" : "Marked";
  if (!gain && !cured)
    throw new Error(`${target.name} is at full vitality and is free of ${name}.`);
  target.vitality += gain;
  if (cured) clear(target, remedy);
  const result = [];
  if (gain) result.push(`+${gain} vitality (${target.vitality}/${target.maximumVitality})`);
  if (cured) result.push(`${name} cleared`);
  return `${target.name}: ${result.join(", ")}.`;
}

function clearConditions(unit: Unit, keepBrace = false): string {
  const previous = unit.conditions.filter((status) => !keepBrace || status !== "braced").join(", ");
  unit.conditions = unit.conditions.filter((status) => keepBrace && status === "braced");
  unit.restraintSource = null;
  return previous ? ` Cleared ${previous}.` : "";
}

function surrenderBlock(battle: Battle, target: Unit, threshold: number): string | null {
  if (target.kind !== "human") return "Only people can surrender. Choose a human enemy.";
  const allies = battle.units.filter(
    (unit) =>
      unit.side === target.side &&
      unit.id !== target.id &&
      alive(unit) &&
      distance(unit.position, target.position) <= 2
  );
  const reasons = [];
  if (target.vitality > threshold)
    reasons.push(`Reduce ${target.name} from ${target.vitality} to 1–${threshold} vitality.`);
  if (allies.length)
    reasons.push(
      `Isolate them from allies within 2 tiles: ${allies.map((unit) => unit.name + " (" + key(unit.position) + ")").join(", ")}.`
    );
  return reasons.join(" ") || null;
}

function nearbyAllies({ battle, actor }: Context) {
  return battle.units.filter(
    (unit) =>
      unit.side === actor.side && alive(unit) && distance(unit.position, actor.position) <= 2
  );
}

const effects: Record<string, Effect> = {
  brace: ({ battle, actor, point }) => {
    if (distance(actor.position, point) > 1 || !open(battle, point, actor.id))
      throw new Error("Choose an open adjacent tile.");
    setTile(battle, point, "c");
    if (actor.skills.includes("tarn-good-brace")) actor.guard = 1;
    return "Temporary cover placed: incoming damage reduced by 1.";
  },
  steady: (context) => {
    requireTarget(context, "ally", 1).guard = 1;
    return "Ally gains Guard.";
  },
  mark: (context) => {
    condition(requireTarget(context, "enemy", 5), "marked");
    return "Marked: next strike gains 1 power.";
  },
  traverse: travel,
  gone: travel,
  treat: (context) => {
    const target = requireTarget(context, "ally", 1);
    if (target.id === context.actor.id) throw new Error("Choose an adjacent ally to treat.");
    return restoreAlly(target, 1, "marked");
  },
  surrender: (context) => {
    const threshold = context.actor.skills.includes("sela-terms-spoken") ? 3 : 2;
    const target = context.target;
    if (!target || target.side === context.actor.side)
      throw new Error(
        `Choose an isolated human enemy at 1–${threshold} vitality within 3 visible tiles.`
      );
    if (
      distance(context.actor.position, target.position) > 3 ||
      !visible(context.battle, context.actor.position, target.position)
    )
      throw new Error("Move Sela within 3 tiles with a clear line of sight.");
    const blocked = surrenderBlock(context.battle, target, threshold);
    if (blocked) throw new Error(blocked);
    requireReachable(context.battle, target);
    target.surrendered = true;
    return `${target.name} surrenders. They remain safe on the board.`;
  },
  tool: (context) => {
    const target = requireTarget(context, "enemy", 1);
    let bonus = target.kind === "human" ? 2 : 3;
    if (target.kind !== "human" && context.actor.skills.includes("tarn-shear-pin")) bonus += 2;
    return attack(context.battle, context.actor, target, bonus);
  },
  interpose: (context) => {
    const target = requireTarget(context, "enemy", 6);
    const intent = context.battle.intents.find((entry) => entry.unitId === target.id);
    if (!target.ready || intent?.action !== "strike" || intent.targetId === context.actor.id)
      throw new Error("Choose an enemy with a pending strike against someone else.");
    const blocked = intentBlock(context.battle, { ...intent, targetId: context.actor.id });
    if (blocked) throw new Error(`Cannot redirect this strike: ${blocked}.`);
    intent.targetId = context.actor.id;
    return `${target.name}'s intent now targets ${context.actor.name}.`;
  },
  codes: (context) => {
    const objective = context.battle.objectives.find(
      (entry) => distance(entry.position, context.point) === 0
    );
    if (
      objective &&
      objective.kind === "breach" &&
      context.battle.mission === 6 &&
      objective.id.startsWith("relay-") &&
      distance(context.actor.position, context.point) <= 1
    ) {
      if (complete(objective)) throw new Error("This device is already disabled.");
      const [blocker] = contesting(context.battle, objective);
      if (blocker) throw new Error(`${blocker.name} blocks this marker.`);
      return work(context.battle, objective, context.actor, true);
    }
    const target = requireTarget(context, "enemy", 1);
    if (target.kind !== "drone") throw new Error("Choose an adjacent drone or lock relay.");
    return takeDown(context.battle, target, "Device safely disabled.");
  },
  order: (context) => {
    const target = requireTarget(context, "ally", 1);
    const objective = context.battle.objectives.find(
      (entry) => !complete(entry) && !entry.failed && !prerequisite(context.battle, entry)
    );
    if (!objective || target.id === context.actor.id)
      throw new Error("Choose another ally while an objective remains.");
    const candidates = context.battle.tiles
      .flatMap((row, y) => [...row].map((_, x) => ({ x, y })))
      .filter((point) => pathTo(context.battle, target, point, 2)?.length)
      .sort((a, b) => distance(a, objective.position) - distance(b, objective.position));
    if (!candidates[0]) throw new Error("No route is available.");
    target.position = candidates[0];
    target.moved = true;
    return `${target.name} moves to ${target.position.x}, ${target.position.y}.`;
  },
  rally: (context) => {
    const changesByUnit = nearbyAllies(context)
      .map((unit) => {
        const changes = [];
        if (!unit.guard) changes.push("Guard gained");
        if (unit.conditions.includes("restrained")) changes.push("Restrained cleared");
        unit.guard = 1;
        clear(unit, "restrained");
        return changes.length ? `${unit.name}: ${changes.join(", ")}.` : "";
      })
      .filter(Boolean);
    if (!changesByUnit.length)
      throw new Error("Everyone nearby already has Guard and is free of restraints.");
    return changesByUnit.join(" ");
  },
  ready: (context) => {
    const target = requireTarget(context, "ally", 1);
    if (target.ready || target.id === context.actor.id)
      throw new Error("Choose another ally who has already acted.");
    once(context.actor, "ready");
    target.ready = true;
    return `${target.name} is ready again.`;
  },
  slip: ({ battle, actor, point }) => {
    if (
      actor.conditions.includes("restrained") ||
      distance(actor.position, point) > 3 ||
      !open(battle, point)
    )
      throw new Error("Choose an empty tile within 3; clear restraint first.");
    actor.position = point;
    actor.moved = true;
    return "Iven crosses the closed route.";
  },
  gate: ({ battle, actor, point }) => {
    const range = actor.template === "iven" ? 3 : 1;
    if (
      distance(actor.position, point) > range ||
      tileAt(battle, point) !== "#" ||
      point.x < 1 ||
      point.x > 10 ||
      point.y < 1 ||
      point.y > 7
    )
      throw new Error("Choose an internal wall in range.");
    once(actor, "gate");
    setTile(battle, point, ".");
    return "A new passage opens for this mission.";
  },
  revive: ({ battle, actor, point }) => {
    const target = battle.units.find(
      (unit) =>
        unit.side === actor.side && unit.vitality === 0 && distance(unit.position, point) === 0
    );
    if (!target || distance(actor.position, point) > 1 || unitAt(battle, point))
      throw new Error("Choose an adjacent fallen ally on an unoccupied tile.");
    once(actor, "revive");
    target.vitality = 2;
    target.ready = true;
    return `${target.name} returns ready with 2 vitality.${clearConditions(target)}`;
  },
  cleanse: (context) => {
    const effects = nearbyAllies(context).flatMap((unit) => {
      const restored = unit.vitality < unit.maximumVitality;
      if (restored) unit.vitality++;
      const removed = clearConditions(unit, true);
      if (!restored && !removed) return [];
      return [unit.name + (restored ? " +1 vitality." : "") + removed];
    });
    if (!effects.length) throw new Error("No wounds or harmful conditions within 2 tiles.");
    return effects.join(" ");
  },
  corridor: ({ battle, actor }) => {
    const targets = battle.units.filter(
      (unit) =>
        unit.side !== actor.side &&
        alive(unit) &&
        unit.ready &&
        !unit.conditions.includes("jammed") &&
        distance(unit.position, actor.position) <= 3
    );
    if (!targets.length) throw new Error("No pending enemy actions within 3 tiles.");
    targets.forEach((unit) => condition(unit, "jammed"));
    return (
      "Guard this round · " +
      targets.map((unit) => unit.name + " (" + key(unit.position) + ")").join(", ")
    );
  },
  grid: ({ battle, actor, point }) => {
    if (actor.position.x !== point.x && actor.position.y !== point.y)
      throw new Error("Choose a tile in the same row or column.");
    if (distance(actor.position, point) > 3 || !visible(battle, actor.position, point))
      throw new Error("Choose a visible tile within 3.");
    const dx = Math.sign(point.x - actor.position.x);
    const dy = Math.sign(point.y - actor.position.y);
    for (let i = 1; i <= distance(actor.position, point); i += 1)
      setTile(battle, { x: actor.position.x + dx * i, y: actor.position.y + dy * i }, "c");
    return "A line of linked cover protects the route.";
  },
  disable: (context) => {
    const target = requireTarget(context, "enemy", 3);
    if (target.kind === "human") throw new Error("Choose a machine.");
    return takeDown(context.battle, target, "Machine safely disabled.");
  },
  jam: (context) => {
    condition(requireTarget(context, "enemy", 4), "jammed");
    return "Enemy jammed: declared intent becomes Guard.";
  },
  return: (context) => {
    const target = requireTarget(context, "enemy", 4);
    if (target.template !== "field-coordinator") throw new Error("Choose a field coordinator.");
    const result = "The coordinator accepts the returned order and stands down.";
    return takeDown(context.battle, target, result, true);
  },
  stand: ({ battle, actor }) => {
    const willing = battle.units.filter(
      (unit) =>
        unit.side !== actor.side &&
        alive(unit) &&
        distance(unit.position, actor.position) <= 3 &&
        !surrenderBlock(battle, unit, 3)
    );
    if (!willing.length)
      throw new Error(
        "Within 3 tiles, find a human enemy at 1–3 vitality with no standing allies within 2 tiles."
      );
    return willing
      .map((unit) => {
        unit.surrendered = true;
        return `${unit.name} (${key(unit.position)}) surrenders.`;
      })
      .join(" ");
  },
  record: (context) => {
    const target = requireTarget(context, "enemy", 6);
    context.actor.power = target.power;
    context.actor.range = target.range;
    return `Copied weapon: power ${target.power}, range ${target.range}, until mission end.`;
  },
};

export function applyAbility(battle: Battle, actor: Unit, point: Point, item: Ability): string {
  if (isPassive(item)) throw new Error("This skill applies automatically.");
  if (actor.conditions.includes("jammed")) throw new Error("Skills are unavailable while Jammed.");
  return effects[item.id]({ battle, actor, point, target: unitAt(battle, point) ?? null, item });
}
