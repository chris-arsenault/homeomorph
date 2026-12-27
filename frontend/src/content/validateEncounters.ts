import boards from "./boards.json";
import { characters } from "./characters";
import { levelIds } from "./levels";
import { enemies } from "./enemies";
import { deploymentPoints, encounters, mapTiles } from "./encounters";
import type { Encounter } from "./encounters";
import type { Post } from "./types";
import { skillChoices } from "./skills";
import { validateContent } from "./validate";

function badGoal(encounter: Encounter, goal: string | null) {
  return goal !== null && !encounter.tasks.some((task) => task.id === goal);
}

/** Every primary fight needs opponents: a contested marker, a target or a wave it calls. */
function uncontested(encounter: Encounter, id: string) {
  const { enemies, waves } = encounter;
  const sent = [...enemies, ...waves.flatMap((wave) => wave.units)];
  const calls = waves.some(({ when }) => when === id || when.startsWith(id + "."));
  return !calls && !sent.some((post) => post.goal === id);
}

function taskErrors(encounter: Encounter, posts: Post[]) {
  return encounter.tasks.flatMap((task) => {
    const targets = posts.filter((post) => post.goal === task.id).length;
    const empty = !task.optional && uncontested(encounter, task.id);
    return [
      ...(empty ? [`${task.id} has no fight.`] : []),
      ...(task.kind === "defeat" && targets < task.needed ? [`${task.id} lacks targets.`] : []),
    ];
  });
}

function waveErrors(encounter: Encounter) {
  const cues = encounter.waves.map((wave) => wave.when);
  const unknown = cues.filter((cue) => cue !== "final" && badGoal(encounter, cue.split(".")[0]));
  return [
    ...(cues.includes("final") ? [] : ["missing final wave."]),
    ...unknown.map((cue) => `unknown wave cue ${cue}.`),
  ];
}

function validateFight(encounter: Encounter): string[] {
  const posts = [...encounter.enemies, ...encounter.waves.flatMap((wave) => wave.units)];
  const checks: [boolean, string][] = [
    [posts.some((post) => !enemies.some((enemy) => enemy.id === post.role)), "unknown enemy."],
    [encounter.enemies.length > 6, "enemy budget exceeded."],
    [new Set(posts.map((post) => post.role)).size > 6, "too many enemy roles."],
    [posts.some((post) => badGoal(encounter, post.goal)), "unknown enemy goal."],
  ];
  const errors = checks.filter(([failed]) => failed).map(([, message]) => message);
  if (encounter.streets) return errors;
  return [...errors, ...waveErrors(encounter), ...taskErrors(encounter, posts)];
}

export function validateDeployment(encounter: Encounter, tiles: readonly string[]): string[] {
  const errors: string[] = [];
  const spawns = [...deploymentPoints, ...encounter.enemies.map((enemy) => enemy.position)];
  const points = [
    ...spawns,
    ...encounter.tasks.map((task) => task.position),
    ...encounter.waves.flatMap((wave) => wave.units.map((post) => post.position)),
  ];
  if (points.some(({ x, y }) => ![".", "c", "+"].includes(tiles[y]?.[x])))
    errors.push("spawn or objective outside playable terrain.");
  if (new Set(spawns.map(({ x, y }) => `${x},${y}`)).size !== spawns.length)
    errors.push("overlapping spawn.");
  return [...errors, ...validateFight(encounter)];
}

/** Boards are twelve by nine. Fights with their own layout get sixteen by ten. */
function validBoard({ layout, shiftRound }: Encounter, tiles: readonly string[]) {
  const [width, height] = layout ? [16, 10] : [12, 9];
  const thresholds = tiles.join("").split("+").length - 1;
  return (
    tiles.length === height &&
    tiles.every((row) => row.length === width && /^[#.c+]+$/.test(row)) &&
    (shiftRound === 0 || thresholds === 1)
  );
}

export function validateCampaign(): string[] {
  const errors = validateContent({
    missions: levelIds.map((id, sequence) => ({ id, sequence })),
    characters,
    enemies,
    skills: skillChoices,
  });
  if (boards.version !== 1) errors.push("Unsupported map version.");
  if (deploymentPoints.length !== 4) errors.push("Four crew positions required.");
  if (encounters.length !== 10) errors.push("The campaign requires ten playable sequences.");
  encounters.forEach((encounter, index) => {
    const tiles = mapTiles(index);
    if (!validBoard(encounter, tiles)) errors.push(`Mission ${index}: invalid board.`);
    errors.push(
      ...validateDeployment(encounter, tiles).map((error) => `Mission ${index}: ${error}`)
    );
    if (!encounter.tasks.some((task) => !task.optional))
      errors.push(`Mission ${index}: missing primary objective.`);
    if (new Set(encounter.tasks.map((task) => task.id)).size !== encounter.tasks.length)
      errors.push(`Mission ${index}: duplicate objective.`);
  });
  return errors;
}
