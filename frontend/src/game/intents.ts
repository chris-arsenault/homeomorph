import { alive, condition, damage, distance, open, same, strike, visible } from "./board";
import { findTask, sabotage, vulnerable } from "./objectives";
import type { Battle, Intent, Unit } from "./types";
export { declareIntents } from "./planning";

export function intentBlock(battle: Battle, intent: Intent): string | null {
  const enemy = battle.units.find((unit) => unit.id === intent.unitId);
  if (!enemy || !alive(enemy)) return "incapacitated or surrendered";
  if (enemy.conditions.includes("jammed")) return "jammed";
  if (intent.path.some((point) => !open(battle, point, enemy.id))) return "declared path blocked";
  if (intent.action === "sabotage") {
    const task = findTask(battle, intent.targetId);
    if (!task || !vulnerable(battle, task)) return "nothing left to damage";
    return distance(intent.destination, task.position) > 1 ? "target moved away" : null;
  }
  if (intent.action !== "strike") return null;
  return targetBlock(battle, intent, enemy);
}

function targetBlock(battle: Battle, intent: Intent, enemy: Unit): string | null {
  const target = battle.units.find((unit) => unit.id === intent.targetId);
  if (!target || !alive(target)) return "target unavailable";
  if (intent.aim && !same(intent.aim, target.position))
    return "target left the surveyor's marked tile";
  if (distance(intent.destination, target.position) > enemy.range)
    return "target moved out of range";
  if (!visible(battle, intent.destination, target.position)) return "line of sight blocked";
  return null;
}

function commandBonus(battle: Battle, enemy: Unit): number {
  const witness = battle.units.some(
    (unit) =>
      alive(unit) &&
      unit.skills.includes("sela-witness") &&
      distance(unit.position, enemy.position) <= 1
  );
  if (witness) return 0;
  return battle.units.some(
    (unit) =>
      unit.template === "field-coordinator" &&
      alive(unit) &&
      !unit.conditions.includes("jammed") &&
      unit.id !== enemy.id &&
      distance(unit.position, enemy.position) <= 2
  )
    ? 1
    : 0;
}

function moveText(enemy: Unit, { destination }: Intent) {
  return same(enemy.position, destination) ? "" : `Move to ${destination.x},${destination.y}; `;
}

function describeStrike(battle: Battle, intent: Intent, enemy: Unit) {
  const target = battle.units.find((unit) => unit.id === intent.targetId);
  if (!target) return "Guard";
  const afterMove = { ...enemy, position: intent.destination };
  const loss = Math.min(
    target.vitality,
    damage(battle, afterMove, target, commandBonus(battle, afterMove))
  );
  const status = enemy.template === "restraint-drone" ? "; Restrained" : "; Marked";
  const applies = loss > 0 && ["restraint-drone", "retrieval-officer"].includes(enemy.template);
  return `${moveText(enemy, intent)}${target.name}: −${loss} vitality${applies ? status : ""}`;
}

function describeSabotage(battle: Battle, intent: Intent, enemy: Unit) {
  const task = findTask(battle, intent.targetId)!;
  return `${moveText(enemy, intent)}Sabotage · ${task.name}: ${task.integrity} → ${task.integrity - 1} integrity`;
}

function describeGuard({ destination: { x, y } }: Intent, enemy: Unit) {
  if (enemy.assignment === "flee")
    return `Carry it to ${enemy.exit!.x},${enemy.exit!.y}; now at ${x},${y}`;
  const action = same(enemy.position, { x, y }) ? "Stay here" : `Move to ${x},${y}`;
  return `${action}; Guard: reduce next damaging strike by 1`;
}

export function describeIntent(battle: Battle, intent: Intent): string {
  const enemy = battle.units.find((unit) => unit.id === intent.unitId);
  const blocked = intentBlock(battle, intent);
  if (blocked) return `Guard (${blocked})`;
  if (!enemy) return "Guard";
  switch (intent.action) {
    case "lock":
      return "Channel lock: +1 pressure";
    case "sabotage":
      return describeSabotage(battle, intent, enemy);
    case "guard":
      return describeGuard(intent, enemy);
    default:
      return describeStrike(battle, intent, enemy);
  }
}

/** Runners who reach their exit take the prize with them. */
function escape(battle: Battle, enemy: Unit) {
  if (enemy.assignment !== "flee" || !enemy.exit || !same(enemy.position, enemy.exit)) return false;
  const task = findTask(battle, enemy.goal);
  if (task) task.failed = true;
  battle.units = battle.units.filter((unit) => unit.id !== enemy.id);
  battle.intents = battle.intents.filter((intent) => intent.unitId !== enemy.id);
  battle.log.push(`${enemy.name} gets away. ${task?.name ?? "The chance"} is lost.`);
  return true;
}

export function resolveEnemy(battle: Battle, enemy: Unit): void {
  const intent = battle.intents.find((entry) => entry.unitId === enemy.id);
  enemy.ready = false;
  enemy.guard = 0;
  const blocked = intent ? intentBlock(battle, intent) : "no declared action";
  if (!intent || blocked) {
    enemy.guard = 1;
    enemy.conditions = enemy.conditions.filter((item) => item !== "jammed");
    battle.log.push(`${enemy.name}: Guard (${blocked}).`);
    return;
  }
  enemy.position = intent.destination;
  if (escape(battle, enemy)) return;
  if (intent.action === "sabotage") {
    battle.log.push(sabotage(battle, enemy, findTask(battle, intent.targetId)!));
    return;
  }
  if (intent.action === "lock") {
    battle.pressure += 1;
    battle.log.push(`${enemy.name}: lock pressure +1 (now ${battle.pressure}).`);
    return;
  }
  const target = battle.units.find((unit) => unit.id === intent.targetId);
  if (intent.action === "strike" && target)
    battle.log.push(strike(battle, enemy, target, commandBonus(battle, enemy)));
  else {
    enemy.guard = 1;
    battle.log.push(`${enemy.name} guards.`);
  }
  if (enemy.template === "linebreaker-rig") condition(enemy, "exposed");
}

export function forecastIntents(source: Battle) {
  const battle = structuredClone(source);
  return battle.intents
    .filter((intent) =>
      battle.units.some((unit) => unit.id === intent.unitId && unit.ready && alive(unit))
    )
    .map((intent) => {
      const enemy = battle.units.find((unit) => unit.id === intent.unitId)!;
      const result = { intent, name: enemy.name, description: describeIntent(battle, intent) };
      resolveEnemy(battle, enemy);
      return result;
    });
}
