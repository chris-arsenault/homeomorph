import { encounters, taskOf } from "../content/encounters";
import { names, story } from "../content/story";
import type { Post, Wave } from "../content/types";
import { alive, distance, open } from "./board";
import { complete, findTask, isPatrol, prerequisite, primaries, targetsOf } from "./objectives";
import type { Battle, Difficulty, Objective, Point, Unit } from "./types";
import { createUnit } from "./units";

export const STANDING_LIMIT = 6;
const standing = (battle: Battle) =>
  battle.units.filter((unit) => unit.side === "enemy" && alive(unit));

export function opponent(post: Post, id: string, elite: number): Unit {
  const unit = createUnit(post.role, id, post.position, [], elite);
  return {
    ...unit,
    name: post.cast ? names[post.cast] : unit.name,
    assignment: post.assignment,
    goal: post.goal,
    exit: post.exit,
  };
}

function extraOfficer(posts: readonly Post[]): Post {
  return { ...posts[0], role: "retrieval-officer", assignment: "hunt", goal: null, cast: null };
}

function call(battle: Battle, wave: Wave, difficulty: Difficulty) {
  battle.called.push(wave.when);
  const units = wave.units.filter((post) => {
    if (!post.unless) return true;
    const task = findTask(battle, post.unless);
    return task ? !complete(task) : !story.resolve(battle.route).includes(post.unless);
  });
  const extras = Array.from({ length: difficulty.waveExtra }, () => extraOfficer(wave.units));
  const round = battle.round + 1 + difficulty.waveDelay;
  [...units, ...extras].forEach((post, i) =>
    battle.incoming.push({ id: `${wave.when}-${i}`, post, round })
  );
}

function callNamed(battle: Battle, key: string, difficulty: Difficulty) {
  const wave = encounters[battle.mission].waves.find((entry) => entry.when === key);
  if (!wave || battle.called.includes(key)) return false;
  call(battle, wave, difficulty);
  return true;
}

function progressKeys(before: Battle, after: Battle) {
  return after.objectives.flatMap((task, i) => {
    const old = before.objectives[i].progress;
    if (task.progress <= old) return [];
    const steps = Array.from(
      { length: task.progress - old },
      (_, n) => `${task.id}.${old + n + 1}`
    );
    return complete(task) ? [...steps, task.id] : steps;
  });
}

/** Call each wave earned by new progress. The last primary always brings the final wave. */
export function callWaves(before: Battle, after: Battle, difficulty: Difficulty) {
  if (after.outcome !== "playing") return;
  for (const key of progressKeys(before, after)) callNamed(after, key, difficulty);
  if (primaries(after).filter((task) => !complete(task)).length === 1)
    callNamed(after, "final", difficulty);
}

const gained = (battle: Battle) =>
  primaries(battle).reduce((total, task) => total + task.progress, 0);

/** True while this round has added nothing, so ending it will bring a patrol. */
export function quietRound(battle: Battle) {
  const started = encounters[battle.mission].enemies.length > 0 || battle.called.length > 0;
  return started && gained(battle) <= battle.ground && !battle.incoming.some(isPatrol);
}

/** Waiting has a price. A round without progress calls one officer to an authored entry. */
export function callPatrol(battle: Battle, difficulty: Difficulty) {
  if (battle.outcome !== "playing") return;
  const quiet = quietRound(battle);
  battle.ground = Math.max(battle.ground, gained(battle));
  if (!quiet) return;
  const entries = encounters[battle.mission].waves.flatMap((wave) => wave.units);
  const count = battle.units.filter((unit) => unit.id.startsWith("patrol-")).length;
  const post = extraOfficer([entries[(count * 3 + 3) % entries.length]]);
  battle.incoming.push({
    id: `patrol-${count}`,
    post: { ...post, exit: null, unless: null },
    round: battle.round + 1 + difficulty.waveDelay,
  });
  battle.log.push("No progress this round. A patrol is on the way.");
}

function finish(battle: Battle, task: Objective) {
  task.progress = task.needed;
  const { track } = taskOf(battle.mission, task.id);
  if (track.length) task.position = track[track.length - 1];
  battle.log.push(`The way is clear. ${task.name}: complete.`);
}

function nextWaveFor(battle: Battle, task: Objective) {
  return encounters[battle.mission].waves.find(
    ({ when, units }) =>
      !battle.called.includes(when) &&
      (when.startsWith(task.id + ".") ||
        (task.kind === "defeat" && units.some((post) => post.goal === task.id)))
  );
}

/**
 * Nobody crosses a cleared map to finish chores. When no opponent is standing or announced,
 * the next objective finishes itself or calls whoever still means to stop it.
 */
export function settle(battle: Battle, difficulty: Difficulty) {
  const { enemies } = encounters[battle.mission];
  if (!enemies.length && !battle.called.length) return;
  while (battle.outcome === "playing" && !standing(battle).length && !battle.incoming.length) {
    const task = primaries(battle).find((o) => !complete(o) && !prerequisite(battle, o));
    if (!task) return;
    const wave = nextWaveFor(battle, task);
    if (wave) {
      call(battle, wave, difficulty);
      return;
    }
    const before = structuredClone(battle);
    finish(battle, task);
    callWaves(before, battle, difficulty);
  }
}

export function syncTargets(battle: Battle) {
  for (const task of battle.objectives) {
    if (task.kind !== "defeat" || task.failed) continue;
    task.progress = Math.min(
      task.needed,
      targetsOf(battle, task).filter((unit) => !alive(unit)).length
    );
  }
}

export function entryPoint(battle: Battle, { position }: Post): Point | undefined {
  if (open(battle, position)) return position;
  return battle.tiles
    .flatMap((row, y) => [...row].map((_, x) => ({ x, y })))
    .filter((point) => open(battle, point) && distance(point, position) <= 2)
    .sort((a, b) => distance(a, position) - distance(b, position))[0];
}

/** Bring announced opponents onto the board. Blocked or surplus arrivals wait. */
export function arrive(battle: Battle, difficulty: Difficulty) {
  battle.incoming = battle.incoming.filter((arrival) => {
    if (arrival.round > battle.round) return true;
    const point = entryPoint(battle, arrival.post);
    if (!point || standing(battle).length >= STANDING_LIMIT) return true;
    const unit = opponent(arrival.post, arrival.id, difficulty.eliteVitality);
    const ambushed = battle.units.some((hero) => hero.skills.includes("nera-known-procedure"));
    battle.units.push({ ...unit, position: point, guard: ambushed ? 0 : 1 });
    battle.log.push(`${unit.name} arrives at ${point.x},${point.y}.`);
    return false;
  });
}

export function waveTrigger(mission: number, key: string) {
  return encounters[mission].waves.find((wave) => wave.when === key)?.trigger ?? null;
}
