import { taskOf } from "../content/encounters";
import { alive, distance, same } from "./board";
import type { Arrival, Battle, Objective, Unit } from "./types";

export const complete = (task: Objective) => task.progress >= task.needed;
export const primaries = (battle: Battle) => battle.objectives.filter((task) => !task.optional);
export const findTask = (battle: Battle, id: string | null) =>
  battle.objectives.find((task) => task.id === id);

export const isHold = (task: Objective) => task.kind === "hold";
const launched = (task: Objective) => task.kind === "escort" && task.progress > 0;

export function prerequisite(battle: Battle, task: Objective) {
  return taskOf(battle.mission, task.id)
    .after.map((id) => findTask(battle, id)!)
    .find((first) => !complete(first));
}

/** Work an enemy can damage: a running model, a rolling tram or a cable already caught. */
export function vulnerable(battle: Battle, task: Objective) {
  if (!task.integrity || prerequisite(battle, task)) return false;
  if (task.kind === "protect") return !complete(task);
  if (task.kind === "escort") return launched(task) && !complete(task);
  return complete(task) && battle.outcome === "playing";
}

/** Opponents on or beside a marker stop all work there unless they are jammed. */
export function contesting(battle: Battle, task: Objective) {
  return battle.units.filter(
    (unit) =>
      unit.side === "enemy" &&
      alive(unit) &&
      !unit.conditions.includes("jammed") &&
      distance(unit.position, task.position) <= 1
  );
}

export function targetsOf(battle: Battle, task: Objective) {
  return task.kind === "defeat"
    ? battle.units.filter((unit) => unit.side === "enemy" && unit.goal === task.id)
    : [];
}

/** Named targets behind an unfinished objective cannot be harmed yet. */
export function shielded(battle: Battle, unit: Unit) {
  const task = findTask(battle, unit.goal);
  return task?.kind === "defeat" && unit.side === "enemy" ? prerequisite(battle, task) : undefined;
}

export function namedTarget(battle: Battle, unit: Unit) {
  return unit.side === "enemy" && findTask(battle, unit.goal)?.kind === "defeat";
}

export function qualifiedCrew(battle: Battle, task: Objective) {
  return battle.units.filter(
    (unit) => unit.side === "crew" && alive(unit) && distance(unit.position, task.position) <= 1
  );
}

export function partner(battle: Battle, task: Objective, actor: Unit) {
  if (task.kind !== "breach" || task.needed - task.progress < 2) return;
  return qualifiedCrew(battle, task).find((worker) => worker.id !== actor.id);
}

export function work(battle: Battle, task: Objective, actor: Unit, codes = false) {
  const helper = codes ? undefined : partner(battle, task, actor);
  const gain = Math.min(task.needed - task.progress, codes || helper ? 2 : 1);
  const bonus = helper ? ` with ${helper.name}` : "";
  task.progress += gain;
  const relief = Math.min(gain, battle.pressure);
  battle.pressure -= relief;
  const status = complete(task) ? " Complete." : "";
  const lock = relief ? ` Pressure −${relief}.` : "";
  if (task.kind === "escort") return `${task.name}: under way.`;
  return `${task.name}${bonus}: ${task.progress}/${task.needed}.${status}${lock}`;
}

function advanceHold(battle: Battle, task: Objective) {
  const [blocker] = contesting(battle, task);
  const [speaker] = qualifiedCrew(battle, task);
  if (speaker && !blocker) task.progress++;
  const reason = blocker ? `${blocker.name} is in the way` : "Nobody there";
  const result = speaker && !blocker ? `${speaker.name} holds` : reason;
  battle.log.push(`${task.name}: ${result} · ${task.progress}/${task.needed} rounds.`);
}

export const TRAM_SPEED = 2;

function advanceEscort(battle: Battle, task: Objective) {
  const { track } = taskOf(battle.mission, task.id);
  for (let i = 0; i < TRAM_SPEED && !complete(task); i++) {
    const next = track[task.progress];
    const blocker = battle.units.find(
      (unit) => unit.side === "enemy" && alive(unit) && same(unit.position, next)
    );
    if (blocker) {
      battle.log.push(`${task.name}: ${blocker.name} blocks the line.`);
      return;
    }
    task.position = next;
    task.progress++;
  }
  battle.log.push(`${task.name}: ${task.progress}/${task.needed}.`);
}

/** Patrols answer a quiet round. They are not part of an authored wave. */
export const isPatrol = ({ id }: Arrival) => id.startsWith("patrol-");

export function roundObjectives(battle: Battle) {
  for (const task of battle.objectives) {
    if (complete(task) || prerequisite(battle, task)) continue;
    if (task.kind === "hold") advanceHold(battle, task);
    else if (launched(task)) advanceEscort(battle, task);
    else if (
      task.kind === "protect" &&
      (task.progress || !battle.incoming.some((arrival) => !isPatrol(arrival)))
    ) {
      task.progress++;
      battle.log.push(`${task.name}: ${task.progress}/${task.needed} rounds.`);
    }
  }
}

/** One hit on a protected object. A caught cable that reaches zero has to be caught again. */
export function sabotage(battle: Battle, enemy: Unit, task: Objective) {
  task.integrity--;
  if (task.integrity > 0)
    return `${enemy.name} hits ${task.name}: ${task.integrity} integrity left.`;
  if (task.kind !== "breach") return `${enemy.name} destroys the target: ${task.name}.`;
  task.progress = 0;
  task.integrity = taskOf(battle.mission, task.id).integrity;
  return `${enemy.name} breaks the line: ${task.name} must be done again.`;
}

export function destroyed(battle: Battle) {
  return battle.objectives.find(
    (task) => taskOf(battle.mission, task.id).integrity > 0 && task.integrity <= 0
  );
}

export function workHint(battle: Battle, actor: Unit) {
  const task = battle.objectives.find(
    (o) =>
      !complete(o) &&
      !o.failed &&
      !prerequisite(battle, o) &&
      distance(o.position, actor.position) <= 1
  );
  if (!task || task.kind === "defeat" || task.kind === "protect" || launched(task)) return;
  const [blocker] = contesting(battle, task);
  if (blocker) return `${blocker.name} blocks this marker. Move or defeat them first.`;
  if (isHold(task)) return "Stay here until round end and keep opponents away.";
  const helper = partner(battle, task, actor);
  if (helper) return `${helper.name} is in position. Interact for 2 progress.`;
  if (task.needed - task.progress >= 2)
    return "A second worker beside this marker doubles progress.";
}
