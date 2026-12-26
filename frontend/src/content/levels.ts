import type { CampaignAct } from "./types";

const acts = new Map<string, CampaignAct>([
  ["act-i", "I"],
  ["act-ii", "II"],
  ["act-iii", "III"],
  ["epilogue", "Epilogue"],
]);

export function campaignAct(parents: readonly string[]): CampaignAct {
  const labels = parents.flatMap((id) => acts.get(id) ?? []);
  if (labels.length !== 1) throw Error("Expected one act in " + parents.join(", "));
  return labels[0];
}

export const levelIds = [
  "before-the-turn",
  "receiving-light",
  "emergency-custody",
  "the-unreceived",
  "willing-passage",
  "the-quiet-map",
  "a-safe-shape",
  "terms-of-survival",
  "homeomorph",
  "aftershape",
];
export function isWalk(mission: number) {
  return mission === 4 || mission === 9;
}
