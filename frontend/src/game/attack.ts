import { strike } from "./board";
import { namedTarget, shielded } from "./objectives";
import type { Battle, Unit } from "./types";

function reachable(battle: Battle, target: Unit) {
  const first = shielded(battle, target);
  if (first) throw new Error(`${target.name} is protected until this is done: ${first.name}.`);
}

/** Each worker attacks once per activation. The other action is for moving, working or cover. */
export function attack(battle: Battle, actor: Unit, target: Unit, bonus = 0) {
  if (actor.used.includes("turn-strike")) throw new Error("One attack per activation.");
  reachable(battle, target);
  actor.used.push("turn-strike");
  return strike(battle, actor, target, bonus);
}

const NAMED_DAMAGE = 3;

/** Skills that take someone out at once only wound the target of a Defeat objective. */
export function takeDown(battle: Battle, target: Unit, result: string, surrender = false) {
  reachable(battle, target);
  if (namedTarget(battle, target) && target.vitality > NAMED_DAMAGE) {
    target.vitality -= NAMED_DAMAGE;
    return `${target.name} holds on: −${NAMED_DAMAGE} vitality.`;
  }
  if (surrender) target.surrendered = true;
  else target.vitality = 0;
  return result;
}

export { reachable as requireReachable };
