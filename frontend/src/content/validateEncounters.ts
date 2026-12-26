import boards from "./boards.json";
import { characters } from "./characters";
import { levelIds } from "./levels";
import { enemies } from "./enemies";
import { deploymentPoints, encounters, mapTiles } from "./encounters";
import type { Encounter } from "./encounters";
import { skillChoices } from "./skills";
import { validateContent } from "./validate";

export function validateDeployment(encounter: Encounter, tiles: readonly string[]): string[] {
  const errors: string[] = [];
  const points = [
    ...deploymentPoints,
    ...encounter.enemies.map((enemy) => enemy.position),
    ...encounter.tasks.map((task) => task.position),
  ];
  if (points.some(({ x, y }) => ![".", "c", "+"].includes(tiles[y]?.[x])))
    errors.push("spawn or objective outside playable terrain.");
  const unique = new Set(points.map(({ x, y }) => `${x},${y}`));
  if (unique.size !== points.length) errors.push("overlapping spawn or objective.");
  const roles = encounter.enemies.map((enemy) => enemy.id);
  if (encounter.reinforcement) roles.push(encounter.reinforcement);
  if (roles.some((id) => !enemies.some((enemy) => enemy.id === id))) errors.push("unknown enemy.");
  if (encounter.enemies.length > 6 || new Set(roles).size > 5)
    errors.push("enemy budget exceeded.");
  if (
    encounter.enemyArrival &&
    (!encounter.enemies.length ||
      !encounter.tasks.some((task) => task.id === encounter.enemyArrival?.after))
  )
    errors.push("arrival requires enemies and an objective.");
  return errors;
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
    if (tiles.length !== 9 || tiles.some((row) => !/^[#.c+]{12}$/.test(row)))
      errors.push(`Mission ${index}: invalid board.`);
    errors.push(
      ...validateDeployment(encounter, tiles).map((error) => `Mission ${index}: ${error}`)
    );
    if (!encounter.tasks.some((task) => !task.optional))
      errors.push(`Mission ${index}: missing primary objective.`);
    if (
      encounter.hold &&
      !encounter.tasks.some(
        (t) => t.id === encounter.hold?.task && !t.optional && t.needed <= encounter.deadline
      )
    )
      errors.push(`Mission ${index}: missing or impossible hold objective.`);
    if (new Set(encounter.tasks.map((task) => task.id)).size !== encounter.tasks.length)
      errors.push(`Mission ${index}: duplicate objective.`);
  });
  return errors;
}
