import { describe, expect, it } from "vitest";
import { deploy, difficulties, newSession } from "../campaign";
import type { Session } from "../types";
import { playMission, type Player, type Report } from "./plan";

export function session(mission: number, mode = 1, roster?: string[]): Session {
  const start = newSession(difficulties[mode]);
  const completed = Array.from({ length: mission }, (_, i) => i);
  return deploy({ ...start, mission, completed, roster: roster ?? start.roster });
}

// Play is deterministic, so each player needs to fight a mission once per difficulty.
const reports = new Map<string, Report>();
function play(mission: number, player: Player, mode = 1) {
  const id = `${mission} ${player} ${mode}`;
  const report =
    reports.get(id) ?? playMission(session(mission, mode), { player, optional: false });
  reports.set(id, report);
  return report;
}

/** The checks every fight must pass. Each act has its own file so they can run side by side. */
export function checkFights(missions: number[]) {
  describe.each(missions)("fight %i", (mission) => {
    it.each([0, 1, 2])("is won by a mixed plan on difficulty %i", (mode) => {
      expect(play(mission, "mixed", mode).outcome).toBe("won");
    });

    it.each(["clear", "rush", "mixed"] as const)("never leaves %s play with chores", (player) => {
      const result = play(mission, player);
      expect(result.dead).toBe(0);
      if (result.outcome === "won") expect(result.opposition).toBeGreaterThan(0);
    });

    it("punishes running past the opposition", () => {
      const rush = play(mission, "rush");
      const summary = `${rush.outcome}, round ${rush.battle.round}, ${rush.fallen} down`;
      expect(rush.outcome === "lost" || rush.fallen >= 2, summary).toBe(true);
    });

    it("rewards working during the fight over clearing first", () => {
      const clear = play(mission, "clear");
      const mixed = play(mission, "mixed");
      const later = clear.battle.round - mixed.battle.round;
      const worse = mixed.vitality - clear.vitality;
      const summary = `${clear.outcome}, ${later} rounds later, ${worse} vitality worse`;
      expect(clear.outcome === "lost" || later >= 2 || worse >= 6, summary).toBe(true);
    });
  });
}
