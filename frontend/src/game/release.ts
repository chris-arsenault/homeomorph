import { episodeEnd } from "../../campaign-release";
import { levelIds } from "../content/levels";
import type { Session } from "./types";

const endIndex = levelIds.indexOf(episodeEnd);
if (endIndex < 0) throw new Error("Unknown episode end level: " + episodeEnd);

export const releasedMissionCount = endIndex + 1;

export function isEpisodePaused({ mission, stage }: Pick<Session, "mission" | "stage">): boolean {
  // Interludes belong to the level just completed.
  return mission - Number(stage === "interlude") >= releasedMissionCount;
}
