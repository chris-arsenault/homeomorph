import { eventCall, logText, radioCall } from "./radio";
import { level } from "../content/story";
import { isHold, optionalDeadline, prerequisite, work } from "./objectives";
import { getAbility, applyAbility, restoreAlly } from "./abilities";
import {
  alive,
  clear,
  condition,
  distance,
  movement,
  pathTo,
  same,
  strike,
  unitAt,
  visible,
  updateTethers,
} from "./board";
import { checkOutcome, endActivation, revealEnemies } from "./turns";
import type { Action, Battle, Command, Difficulty, Point, Transition, Unit } from "./types";

interface Context {
  battle: Battle;
  actor: Unit;
  target: Point;
  difficulty: Difficulty;
}
type Handler = (context: Context) => string;

function interactionTarget({ battle, actor, target, difficulty }: Context) {
  const objective = battle.objectives.find((entry) => same(entry.position, target));
  const range = actor.skills.includes("tarn-bypass") ? 2 : 1;
  if (!objective || distance(actor.position, target) > range)
    throw new Error(`Choose an objective within ${range} tile(s).`);
  if (objective.progress >= objective.needed) throw new Error("This objective is complete.");
  if (objective.optional && battle.round > optionalDeadline(battle, difficulty))
    throw new Error("This optional opportunity has closed.");
  if (isHold(battle, objective))
    throw new Error("Hold this tile or a neighboring tile at round end. No interaction needed.");
  const first = prerequisite(battle, objective);
  if (first) throw new Error(`Complete ${first.name} first.`);
  return objective;
}

function interact(context: Context): string {
  const { battle, actor } = context;
  const objective = interactionTarget(context);
  actor.used.push("turn-interact");
  return work(battle, objective, actor);
}

const handlers: Partial<Record<Action, Handler>> = {
  move: ({ battle, actor, target }) => {
    const range = movement(actor);
    if (!pathTo(battle, actor, target, range)?.length)
      throw new Error("No open route within movement range.");
    actor.position = target;
    actor.moved = true;
    return `${actor.name} moves to ${target.x},${target.y}.`;
  },
  strike: ({ battle, actor, target }) => {
    const defender = unitAt(battle, target);
    if (!defender || defender.side === actor.side) throw new Error("Choose a standing enemy.");
    if (distance(actor.position, target) > actor.range || !visible(battle, actor.position, target))
      throw new Error("Target is out of range or behind a wall.");
    actor.used.push("turn-strike");
    return strike(battle, actor, defender);
  },
  guard: ({ actor }) => {
    actor.guard = 1;
    if (actor.skills.includes("mara-holdfast")) condition(actor, "braced");
    return `${actor.name} gains Guard until the next activation. Guard does not stack.`;
  },
  assist: ({ battle, actor, target }) => {
    const ally = unitAt(battle, target);
    if (!ally || ally.side !== actor.side || distance(actor.position, target) !== 1)
      throw new Error("Choose an adjacent standing ally who is hurt or restrained.");
    return restoreAlly(ally, actor.skills.includes("sela-field-care") ? 2 : 1, "restrained");
  },
  interact,
};

export function actionCost(unit: Unit, action: Action): number {
  if (
    action === "interact" &&
    unit.skills.includes("nera-chain-of-custody") &&
    !unit.used.includes("turn-interact")
  )
    return 0;
  return getAbility(unit, action)?.cost ?? 1;
}

function act(battle: Battle, action: Action, target: Point, difficulty: Difficulty): string {
  const actor = battle.units.find((unit) => unit.id === battle.activeId);
  if (!actor || !alive(actor)) throw new Error("Choose a ready crew member.");
  const cost = actionCost(actor, action);
  if (battle.ap < cost) throw new Error("Not enough action points. End activation or rewind.");
  const handler = handlers[action];
  const item = getAbility(actor, action);
  if (!handler && !item) throw new Error("This action is not available.");
  const message = handler
    ? handler({ battle, actor, target, difficulty })
    : applyAbility(battle, actor, target, item!);
  battle.ap -= cost;
  battle.log.push(message);
  checkOutcome(battle, difficulty);
  return message;
}

function select(battle: Battle, unitId: string): string {
  if (battle.activeId) throw new Error("Finish the current activation first.");
  const actor = battle.units.find((unit) => unit.id === unitId);
  if (!actor || actor.side !== "crew" || !actor.ready || !alive(actor))
    throw new Error("Choose a ready crew member.");
  battle.activeId = unitId;
  battle.ap = 2;
  actor.guard = 0;
  actor.moved = false;
  clear(actor, "braced");
  actor.used = actor.used.filter((entry) => !entry.startsWith("turn-"));
  return `${actor.name}: 2 action points.`;
}

export function transition(source: Battle, command: Command, difficulty: Difficulty): Transition {
  if (source.outcome !== "playing")
    return { state: source, legal: false, message: "This mission has ended." };
  const state = structuredClone(source);
  try {
    let message: string;
    if (command.type === "select") message = select(state, command.unitId);
    else if (command.type === "end") {
      endActivation(state, difficulty);
      message = state.log
        .slice(source.log.length)
        .map((line) => logText(state, line))
        .join(" ");
    } else message = act(state, command.action, command.target, difficulty);
    updateTethers(state);
    const arrival = revealEnemies(source, state);
    const calls = announcements(source, state, arrival);
    if (arrival) message += " Opponents enter and declare their plans.";
    if (calls.length) {
      state.log.splice(state.log.length - 1, 0, { radio: calls });
      state.storyEvents++;
    }
    state.log = state.log.slice(-60);
    return { state, legal: true, message };
  } catch (error) {
    return {
      state: source,
      legal: false,
      message: error instanceof Error ? error.message : "Invalid action.",
    };
  }
}

export function objectiveSummary(battle: Battle): string {
  if (battle.outcome === "lost") {
    if (battle.pressure >= 8) return "The stabilization lock reached full pressure.";
    if (!battle.units.some((unit) => unit.side === "crew" && alive(unit)))
      return "All four crew members were incapacitated.";
    if (battle.objectives.some((o) => isHold(battle, o) && o.progress < o.needed))
      return "Too few rounds left to hold the line. Keep a worker on or beside marker 3 at round end.";
    return "The deadline passed with unfinished objectives.";
  }
  if (battle.outcome === "won")
    return (
      level(battle.mission, battle.route)
        .debrief[0]?.pages.flatMap((p) => p.parts)
        .find((p) => p.kind === "aftermath")?.text ?? "Mission complete."
    );
  return "Complete the required objectives. Fighting is optional; incapacitation is reversible.";
}

function announcements(source: Battle, state: Battle, arrival?: string) {
  const calls = [radioCall(source, state)];
  if (arrival) calls.push(eventCall(state, arrival));
  if (
    state.units.some((u, i) => u.side === "enemy" && u.surrendered && !source.units[i]?.surrendered)
  )
    calls.push(eventCall(state, "surrender"));
  if (state.outcome !== source.outcome)
    calls.push(eventCall(state, state.outcome === "won" ? "success" : "failure"));
  return calls.flatMap((call) => call?.radio ?? []);
}
