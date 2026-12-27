import { describe, expect, it } from "vitest";
import { dispatch } from "./campaign";
import { session } from "./trials/gates";
import type { Session } from "./types";
import { isPatrol } from "./objectives";
import { callPatrol, quietRound } from "./waves";

/** End every activation without acting until the next round begins. */
function wait(start: Session): Session {
  let current = start;
  while (current.battle!.round === start.battle!.round && current.battle!.outcome === "playing") {
    const next = current.battle!.units.find((unit) => unit.side === "crew" && unit.ready)!;
    current = dispatch(current, { type: "select", unitId: next.id });
    current = dispatch(current, { type: "end" });
  }
  return current;
}
const patrols = (current: Session) =>
  current.battle!.units.filter((unit) => unit.id.startsWith("patrol-"));

describe("patrols", () => {
  it("answer a round without progress on a main objective", () => {
    const start = session(1);
    expect(quietRound(start.battle!)).toBe(true);
    expect(patrols(wait(start))).toHaveLength(1);
  });

  it("stay away while the crew gains ground", () => {
    const { battle, difficulty } = session(1);
    battle!.objectives[0].progress = 1;
    expect(quietRound(battle!)).toBe(false);
    callPatrol(battle!, difficulty);
    expect(battle!.incoming).toEqual([]);
    expect(battle!.ground).toBe(1);
  });

  it("send one officer at a time", () => {
    const { battle, difficulty } = session(1);
    callPatrol(battle!, difficulty);
    callPatrol(battle!, difficulty);
    expect(battle!.incoming.filter(isPatrol)).toHaveLength(1);
  });

  it("never start a fight in the opener or visit the walks", () => {
    expect(patrols(wait(session(0)))).toEqual([]);
    expect(patrols(wait(session(4)))).toEqual([]);
  });
});
