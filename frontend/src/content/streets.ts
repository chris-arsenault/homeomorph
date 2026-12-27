import type { Point } from "./types";

/** A crossing that follows a printed timetable. Open in the listed rounds of each cycle. */
export interface TimedStreet {
  kind: "timed";
  gate: Point;
  cycle: number;
  open: readonly number[];
}

/** A street that stays open while somebody stands on one of its plates. */
export interface PlateStreet {
  kind: "plate";
  gate: Point;
  plates: readonly Point[];
}

export type Street = TimedStreet | PlateStreet;

/** The rules of a walk: which streets move, and where everyone has to finish. */
export interface Streets {
  streets: readonly Street[];
  meeting: readonly Point[];
  meetingName: string;
  tiles: readonly string[];
  /** Tiles per Move for a worker alone and for one leading a family. */
  pace: readonly [number, number];
  /** Stops where a family joins the worker who visits. */
  families: readonly string[];
}

export function openInRound(street: TimedStreet, round: number) {
  return street.open.includes((round - 1) % street.cycle);
}
