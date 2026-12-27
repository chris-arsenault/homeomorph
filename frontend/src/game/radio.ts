import type { Passage } from "@yarnomancy/campaign";
import { level, names, story } from "../content/story";
import { isWalk, levelIds } from "../content/levels";
import type { Battle, LogEntry, RadioEntry } from "./types";

const prefix = "Radio · ";

function entry(parts: readonly Passage[]): RadioEntry | undefined {
  return parts.length ? { radio: parts.map((part) => part.id) } : undefined;
}

function localParts(battle: Battle) {
  return story
    .stage(levelIds[battle.mission], "gameplay", battle.route)
    .flatMap((screen) => screen.pages.flatMap((page) => page.parts));
}

export function eventCall(battle: Battle, trigger: string) {
  return entry(level(battle.mission, battle.route).event(trigger));
}

export function radioCall(before: Battle, after: Battle) {
  if (isWalk(after.mission)) return;
  const story = level(after.mission, after.route);
  const parts = after.objectives.flatMap((task, index) => {
    const old = before.objectives[index].progress;
    // Several steps can land at once. Play each authored step in order.
    return Array.from({ length: Math.max(0, task.progress - old) }, (_, n) => old + n + 1).flatMap(
      (step) => [...story.objective(task.id).onProgress(step, step === task.needed)]
    );
  });
  return entry(parts.filter((part, i) => parts.findIndex((p) => p.id === part.id) === i));
}

export function radioParts(battle: Battle, call: RadioEntry) {
  const passages = new Map(localParts(battle).map((part) => [part.id, part]));
  return call.radio.flatMap((id) => passages.get(id) ?? []);
}

function plainText(parts: readonly Passage[]) {
  return parts
    .map((part) => [names[part.speaker ?? ""], part.text].filter(Boolean).join(" · "))
    .join(" ");
}

export function isRadio(value: LogEntry) {
  return typeof value !== "string" || value.startsWith(prefix);
}

export function latestRadio(battle: Battle) {
  return battle.log.slice().reverse().find(isRadio);
}

export function logText(battle: Battle, value: LogEntry) {
  if (typeof value !== "string") return plainText(radioParts(battle, value));
  return value.startsWith(prefix) ? value.slice(prefix.length) : value;
}

export function restoreRadio(battle: Battle) {
  if (!battle.log.some((line) => typeof line === "string" && isRadio(line))) return;
  const narrative = level(battle.mission, battle.route);
  const triggers = new Set(localParts(battle).flatMap((part) => part.game?.trigger || []));
  const candidates = [...triggers].map((trigger) => narrative.event(trigger));
  for (const task of battle.objectives) {
    const objective = narrative.objective(task.id);
    for (let work = 1; work <= task.needed; work++) {
      candidates.push(objective.onProgress(work, work === task.needed));
    }
  }
  // Earlier saves joined speaker names and text. Recover only exact matches to an authored cue.
  const authored = new Map(candidates.map((parts) => [prefix + plainText(parts), entry(parts)]));
  battle.log = battle.log.map((line) =>
    typeof line === "string" ? (authored.get(line) ?? line) : line
  );
}
