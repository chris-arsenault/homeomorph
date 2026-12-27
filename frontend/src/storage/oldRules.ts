import { encounters } from "../content/encounters";
import { difficulties, deploy } from "../game/campaign";
import { primaries } from "../game/objectives";
import type { Session } from "../game/types";

type Saved = Record<string, unknown>;
const record = (value: unknown): value is Saved =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function updateDifficulty(old: Saved): Saved {
  const { reinforcementDelay, optionalRounds, ...rest } = old;
  if (typeof reinforcementDelay !== "number" || typeof optionalRounds !== "number") return old;
  const preset = difficulties.find((entry) => entry.name === old.name);
  if (preset) return { ...preset };
  return {
    ...rest,
    waveDelay: Math.max(0, reinforcementDelay),
    waveExtra: reinforcementDelay < 0 ? 1 : 0,
    pressureLimit: 8 + Math.sign(optionalRounds) * 2,
  };
}

/** Missions with their own layout once used the same twelve by nine board as the others. */
function smallerBoard({ mission, tiles }: Saved) {
  if (typeof mission !== "number" || !encounters[mission]?.layout || !Array.isArray(tiles))
    return false;
  return tiles.length === 9 && tiles.every((row) => typeof row === "string" && row.length === 12);
}

const earlier = (battle: unknown): battle is Saved =>
  record(battle) && (!("ground" in battle) || smallerBoard(battle));

/** The first One Crossing was an escort. Sparing its pilots, or guiding them, still counts. */
function sparedPilots(value: Saved, battle: Saved) {
  if (value.mission !== 4 || !Array.isArray(battle.units) || !Array.isArray(battle.objectives))
    return false;
  const guided = battle.objectives.some(
    (task) => record(task) && task.id === "guide" && task.progress === task.needed
  );
  const opponents = battle.units.filter((unit) => record(unit) && unit.side === "enemy");
  return opponents.length > 0 && (guided || opponents.some((unit) => unit.surrendered));
}

/**
 * Missions saved before objectives became fights cannot continue under the new rules. Keep the
 * campaign, its choices and its finished missions, and return to the briefing of the one in play.
 * A mission already won stays won.
 */
export function resumeRules(old: Saved): Saved {
  const value = record(old.difficulty)
    ? { ...old, difficulty: updateDifficulty(old.difficulty) }
    : old;
  const { battle: played, story } = value;
  if (!earlier(played)) return value;
  const spared = Array.isArray(story) && sparedPilots(value, played);
  const flags = spared ? [...new Set([...story, "enemy=spared"])] : story;
  const fresh = { ...value, story: flags, battle: null, checkpoint: null, rewindsUsed: 0 };
  const won = played.outcome === "won";
  if (!won) return { ...fresh, stage: "briefing", page: 0, reading: null };
  if (!Array.isArray(value.roster) || !Array.isArray(value.story)) return value;
  const { battle } = deploy({ ...fresh, stage: "briefing", reading: null } as unknown as Session);
  if (!battle) return value;
  for (const task of primaries(battle)) task.progress = task.needed;
  return { ...fresh, battle: { ...battle, outcome: "won" } };
}
