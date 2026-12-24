import type { Battle } from "./types";
import { calls } from "../content/radio";

const prefix = "Radio · ";

export function radioCall(before: Battle, after: Battle) {
  const channel = calls[after.mission];
  if (!channel) return;
  const task = after.objectives.find(
    (entry, index) => entry.progress > before.objectives[index].progress
  );
  if (!task) return;
  const lines = channel[task.id];
  const line =
    typeof lines === "string" ? task.progress === task.needed && lines : lines?.[task.progress - 1];
  return line ? prefix + line : undefined;
}

export function lastCall(battle: Battle) {
  return battle.log
    .slice()
    .reverse()
    .find((line) => line.startsWith(prefix))
    ?.slice(prefix.length);
}
