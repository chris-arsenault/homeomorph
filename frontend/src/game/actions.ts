import { eventCall, logText, radioCall } from "./radio";
import { level } from "../content/story";
import { isWalk } from "../content/levels";
import { attack } from "./attack";
import { complete, contesting, destroyed, isHold, prerequisite, work } from "./objectives";
import { rewardCrew } from "./rewards";
import { syncStreets, visit } from "./streets";
import { callWaves, settle, waveTrigger } from "./waves";
import { getAbility, applyAbility, restoreAlly } from "./abilities";
import {
  alive,
  clear,
  condition,
  distance,
  movement,
  pathTo,
  same,
  unitAt,
  visible,
  updateTethers,
} from "./board";
import { checkOutcome, endActivation } from "./turns";
import type {
  Action,
  Battle,
  Command,
  Difficulty,
  Objective,
  Point,
  Transition,
  Unit,
} from "./types";

interface Context {
  battle: Battle;
  actor: Unit;
  target: Point;
  difficulty: Difficulty;
}
type Handler = (context: Context) => string;

function interactionTarget({ battle, actor, target }: Context) {
  const objective = battle.objectives.find((entry) => same(entry.position, target));
  const range = actor.skills.includes("tarn-bypass") ? 2 : 1;
  if (!objective || distance(actor.position, target) > range)
    throw new Error(`Choose an objective within ${range} tile(s).`);
  if (complete(objective)) throw new Error("This objective is complete.");
  if (objective.failed) throw new Error("This opportunity has gone.");
  const first = prerequisite(battle, objective);
  if (first) throw new Error(`Complete ${first.name} first.`);
  requireHandsOn(objective);
  const [blocker] = contesting(battle, objective);
  if (blocker) throw new Error(`${blocker.name} blocks this marker. Move or defeat them first.`);
  return objective;
}

function requireHandsOn(objective: Objective) {
  if (isHold(objective))
    throw new Error("Hold this tile or a neighboring tile at round end. No interaction needed.");
  if (objective.kind === "defeat") throw new Error("Defeat the marked opponents.");
  if (objective.kind === "protect") throw new Error("Keep opponents away from this.");
  if (objective.kind === "escort" && objective.progress > 0)
    throw new Error("It is already moving. Clear the line ahead.");
}

function interact(context: Context): string {
  const { battle, actor } = context;
  const objective = interactionTarget(context);
  actor.used.push("turn-interact");
  if (objective.kind === "visit") return visit(battle, objective, actor);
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
    return attack(battle, actor, defender);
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
    const before = source.incoming.length;
    advanceFight(source, state, difficulty);
    const calls = announcements(source, state);
    if (state.incoming.length > before && state.outcome === "playing")
      message += ` Opponents on the way: round ${state.incoming[state.incoming.length - 1].round}.`;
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

function advanceFight(source: Battle, state: Battle, difficulty: Difficulty) {
  if (isWalk(state.mission)) syncStreets(state);
  else {
    rewardCrew(source, state);
    callWaves(source, state, difficulty);
    settle(state, difficulty);
  }
  checkOutcome(state, difficulty);
}

export function objectiveSummary(battle: Battle): string {
  if (battle.outcome === "lost") {
    if (!battle.units.some((unit) => unit.side === "crew" && alive(unit)))
      return "All four crew members were incapacitated.";
    const lost = destroyed(battle);
    if (lost) return `${lost.name}: destroyed. Keep opponents from standing beside it.`;
    if (isWalk(battle.mission)) return "The ferry sailed before everyone was aboard.";
    return "Pressure reached its limit. Stop the engineers to stop the clock.";
  }
  if (battle.outcome === "won")
    return (
      level(battle.mission, battle.route)
        .debrief[0]?.pages.flatMap((p) => p.parts)
        .find((p) => p.kind === "aftermath")?.text ?? "Mission complete."
    );
  return "Win the ground each objective stands on. Finishing one brings the next wave.";
}

function announcements(source: Battle, state: Battle) {
  const calls = [radioCall(source, state)];
  for (const key of state.called.slice(source.called.length)) {
    const trigger = waveTrigger(state.mission, key);
    if (trigger) calls.push(eventCall(state, trigger));
  }
  if (
    state.units.some(
      (u) =>
        u.side === "enemy" &&
        u.surrendered &&
        !source.units.some((old) => old.id === u.id && old.surrendered)
    )
  )
    calls.push(eventCall(state, "surrender"));
  if (state.outcome !== source.outcome)
    calls.push(eventCall(state, state.outcome === "won" ? "success" : "failure"));
  return calls.flatMap((call) => call?.radio ?? []);
}
