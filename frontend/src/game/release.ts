import { episodeEnd } from "../../campaign-release";
import { levelIds } from "../content/levels";

const endIndex = levelIds.indexOf(episodeEnd);
if (endIndex < 0) throw new Error("Unknown episode end level: " + episodeEnd);

export const releasedMissionCount = endIndex + 1;

export function isEpisodePaused(mission: number): boolean {
  return mission >= releasedMissionCount;
}
