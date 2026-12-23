import { encounters } from "../content/encounters";
import { alive, distance } from "./board";
import type { Battle, Difficulty, Objective, Unit } from "./types";

export function deadline(mission: number, difficulty: Difficulty) {
  const rounds = encounters[mission].deadline;
  if (!rounds || mission <= 1) return rounds;
  if (difficulty.optionalRounds > 0) return rounds + 2;
  return difficulty.optionalRounds < 0 ? rounds - 1 : rounds;
}

export function optionalDeadline(battle: Battle, difficulty: Difficulty) {
  return Math.min(deadline(battle.mission, difficulty), 7 + difficulty.optionalRounds);
}

export function missedDeadline(battle: Battle, difficulty: Difficulty) {
  const last = deadline(battle.mission, difficulty);
  if (!last) return false;
  const remaining = last - battle.round;
  return (
    remaining <= 0 ||
    battle.objectives.some((o) => isHold(battle, o) && o.needed - o.progress > remaining)
  );
}

export function isHold(battle: Battle, task: Objective) {
  return encounters[battle.mission].hold?.task === task.id;
}

export function qualifiedCrew(battle: Battle, task: Objective) {
  return battle.units.filter(
    (unit) => unit.side === "crew" && alive(unit) && distance(unit.position, task.position) <= 1
  );
}

export function partner(battle: Battle, task: Objective, actor: Unit) {
  if (task.needed - task.progress < 2 || isHold(battle, task)) return;
  return qualifiedCrew(battle, task).find((worker) => worker.id !== actor.id);
}

export function work(battle: Battle, task: Objective, actor: Unit, codes = false) {
  const helper = codes ? undefined : partner(battle, task, actor);
  const gain = Math.min(task.needed - task.progress, codes || helper ? 2 : 1);
  const bonus = helper ? ` with ${helper.name}` : "";
  task.progress += gain;
  const relief = Math.min(gain, battle.pressure);
  battle.pressure -= relief;
  const status = task.progress === task.needed ? " Complete." : "";
  const lock = relief ? ` Pressure −${relief}.` : "";
  return `${task.name}${bonus}: ${task.progress}/${task.needed}.${status}${lock}`;
}

export function prerequisite(battle: Battle, task: Objective) {
  if (task.optional) return;
  const unfinished = battle.objectives.filter((o) => !o.optional && o.progress < o.needed);
  if (task.id === "transmit") return unfinished.find((o) => o.id !== task.id);
}

export function activeLock(battle: Battle) {
  if (battle.mission === 6 && battle.objectives.every((o) => o.optional || o.progress < o.needed))
    return "Finish any relay";
  if (battle.objectives.some((o) => o.id === "renn" && o.progress < o.needed))
    return "Disable Renn’s lock";
  return null;
}

export function roundObjectives(battle: Battle) {
  if (activeLock(battle)) {
    battle.pressure++;
    battle.log.push(`Lock pulse: +1 pressure (${battle.pressure}/8).`);
  }
  const mic = battle.objectives.find((task) => isHold(battle, task));
  if (!mic || mic.progress === mic.needed) return;
  const [speaker] = qualifiedCrew(battle, mic);
  if (speaker) mic.progress++;
  const result = speaker ? `${speaker.name} holds the line` : "Line unattended";
  battle.log.push(`${result} · ${mic.progress}/${mic.needed} rounds.`);
}

export function workHint(battle: Battle, actor: Unit) {
  const task = battle.objectives.find(
    (o) =>
      o.progress < o.needed && !prerequisite(battle, o) && distance(o.position, actor.position) <= 1
  );
  if (!task) return;
  if (isHold(battle, task)) return "Stay here until round end to hold the line.";
  const helper = partner(battle, task, actor);
  if (helper) return `${helper.name} is in position. Interact for 2 progress.`;
  if (task.needed - task.progress >= 2)
    return "A second worker beside this marker doubles progress.";
}
