import { story } from "./story";
import type { MissionDefinition } from "./types";
export const campaign: MissionDefinition[] = story.data.levels.map(
  ({ id, title, location }, sequence) => ({
    id,
    title,
    location,
    sequence,
    act: (["I", "I", "I", "II", "II", "II", "II", "III", "III", "Epilogue"] as const)[sequence],
  })
);
