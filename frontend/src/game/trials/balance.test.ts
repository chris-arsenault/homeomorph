import { describe, expect, it } from "vitest";
import { deploy, difficulties, newSession } from "../campaign";
import { activation, type Approach } from "./plan";
import { simpleActivation } from "./simple";

function trial(mission: number, approach: Approach | "simple", mode = 1) {
  const completed = Array.from({ length: mission }, (_, i) => i);
  let session = deploy({ ...newSession(difficulties[mode]), completed, mission });
  for (let i = 0; i < 48 && session.battle!.outcome === "playing"; i++) {
    session = approach === "simple" ? simpleActivation(session) : activation(session, approach);
  }
  const battle = session.battle!;
  const vitality = battle.units
    .filter((u) => u.side === "crew")
    .reduce((total, u) => total + u.vitality, 0);
  return { won: battle.outcome === "won", round: battle.round, vitality };
}

const combat = [1, 2, 3, 5, 6, 7, 8];
describe("learning curve on the same four workers and earned skills", () => {
  it.each(combat)("supports a planned route through encounter %i on each difficulty", (mission) => {
    for (const mode of [0, 1, 2]) {
      const result = trial(mission, {}, mode);
      expect(result.won, difficulties[mode].name).toBe(true);
    }
  });
  it("allows beginner tactics in the first fights, then rewards planning", () => {
    const simple = combat.map((m) => trial(m, "simple"));
    expect(simple.slice(0, 3).every((r) => r.won)).toBe(true);
    expect(simple.slice(3).filter((r) => !r.won).length).toBeGreaterThanOrEqual(2);
  });
  it("activating threatened workers first lowers losses against the drone", () => {
    const fixed = trial(3, { fixedOrder: true });
    const responsive = trial(3, {});
    expect(fixed.won && responsive.won).toBe(true);
    expect(responsive.vitality).toBeGreaterThan(fixed.vitality);
  });
  it("fighting first protects workers at the locks but delays the Assembly broadcast", () => {
    const locks = trial(6, { fightFirst: true });
    const assembly = trial(7, { fightFirst: true });
    expect(locks.won && assembly.won).toBe(true);
    expect(locks.vitality).toBeGreaterThan(trial(6, {}).vitality);
    expect(assembly.round).toBeGreaterThan(trial(7, {}).round);
  });
  it("clearing opposition first opens a faster route through the archive", () => {
    const cautious = trial(5, { fightFirst: true });
    expect(cautious.won).toBe(true);
    expect(cautious.round).toBeLessThan(trial(5, {}).round);
  });
});
