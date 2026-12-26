import { campaignAct } from "./levels";
import { story } from "./story";
import type { MissionDefinition } from "./types";
export const campaign: MissionDefinition[] = story.data.levels.map(
  ({ id, title, location, parents }, sequence) => ({
    id,
    title,
    location,
    sequence,
    act: campaignAct(parents),
  })
);
