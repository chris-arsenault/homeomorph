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
