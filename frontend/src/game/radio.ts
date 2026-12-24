import type { Battle } from "./types";
import { level, names } from "../content/story";
import { isWalk } from "../content/levels";
const prefix = "Radio · ";
export function eventCall(b: Battle, trigger: string) {
  const parts = level(b.mission, b.route).event(trigger);
  if (parts.length)
    return (
      prefix +
      parts.map((p) => [names[p.speaker ?? ""], p.text].filter(Boolean).join(" · ")).join(" ")
    );
}
export function radioCall(before: Battle, after: Battle) {
  if (isWalk(after.mission)) return;
  const task = after.objectives.find(
    (entry, index) => entry.progress > before.objectives[index].progress
  );
  if (!task) return;
  const lines = level(after.mission, after.route)
    .objective(task.id)
    .onProgress(task.progress, task.progress === task.needed);
  if (lines.length)
    return (
      prefix +
      lines.map((p) => [names[p.speaker ?? ""], p.text].filter(Boolean).join(" · ")).join(" ")
    );
}
export function lastCall(battle: Battle) {
  return battle.log
    .slice()
    .reverse()
    .find((line) => line.startsWith(prefix))
    ?.slice(prefix.length);
}
