import { describe, expect, it } from "vitest";
import { encounters } from "../../content/encounters";
import { distance } from "../board";
import { session } from "./gates";
import {
  after,
  arrival,
  assignments,
  crossFerry,
  depotPlan,
  doors,
  passings,
  roomOf,
  walkDepot,
} from "./walk";

describe("One Crossing", () => {
  const start = session(4);
  const { deadline, tasks } = encounters[4];

  it("can be solved in time, but only by a few assignments", () => {
    const good = assignments(start).filter((round) => round <= deadline);
    expect(good.length).toBeGreaterThan(0);
    expect(good.length).toBeLessThanOrEqual(4);
  });

  it("misses the ferry when each worker takes the nearest stop", () => {
    const left = [...tasks];
    const rounds = start.battle!.units.map((unit) => {
      left.sort(
        (a, b) => distance(unit.position, a.position) - distance(unit.position, b.position)
      );
      return arrival(start, unit, left.shift()!.id);
    });
    expect(Math.max(...rounds)).toBeGreaterThan(deadline);
  });

  it("is won through legal commands by a crew who share out the stops", () => {
    const { battle } = crossFerry(start);
    expect(battle!.outcome, battle!.log.join("\n")).toBe("won");
    expect(battle!.units.filter((unit) => unit.leading)).toHaveLength(3);
  });
});

describe("Aftershape", () => {
  const start = session(9);
  const battle = start.battle!;
  const all = doors(battle);
  const first = battle.units.map((unit) => roomOf(battle, unit.position));
  const label = (rooms: string[]) => [...rooms].sort().join("|");

  it("joins two rooms at every street and never lets one worker leave alone", () => {
    expect(all.every(({ sides, plates }) => sides.length === 2 && plates.length > 0)).toBe(true);
    expect(passings(first.slice(0, 1), all)).toEqual([]);
  });

  it("can be finished from every arrangement the crew can reach", () => {
    const reached = new Map([[label(first), first]]);
    const next = (rooms: string[]) => passings(rooms, all).map((p) => after(rooms, p));
    for (const [, rooms] of reached) for (const to of next(rooms)) reached.set(label(to), to);
    const desk = roomOf(battle, encounters[9].streets!.meeting[0]);
    const safe = new Set([label(first.map(() => desk))]);
    for (let size = 0; size !== safe.size;) {
      size = safe.size;
      const saved = [...reached].filter(([, rooms]) =>
        next(rooms).some((to) => safe.has(label(to)))
      );
      saved.forEach(([name]) => safe.add(name));
    }
    expect([...reached.keys()].filter((name) => !safe.has(name))).toEqual([]);
  });

  it("needs several streets held in turn", () => {
    const plan = depotPlan(battle);
    expect(plan.length).toBeGreaterThanOrEqual(10);
    expect(new Set(plan.map((passing) => passing.holder)).size).toBeGreaterThan(1);
  });

  it("is won through legal commands", () => {
    const end = walkDepot(start).battle!;
    expect(end.outcome, end.log.join("\n")).toBe("won");
  });
});
