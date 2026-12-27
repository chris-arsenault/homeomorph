import { describe, expect, it } from "vitest";
import { transition } from "./actions";
import { deploy, difficulties, dispatch, newSession } from "./campaign";
import { declareIntents } from "./intents";
import { activeLock, deadline, optionalDeadline } from "./objectives";
import { latestRadio, logText } from "./radio";
import { endOutlook } from "./outlook";
import { createUnit } from "./units";

const standard = difficulties[1];
function start(mission: number) {
  return dispatch(deploy({ ...newSession(), mission }), { type: "select", unitId: "mara" }).battle!;
}

describe("shared objectives", () => {
  it("lets an ally who already acted help from an adjacent tile, with exact pressure relief", () => {
    const battle = start(6);
    const [relay] = battle.objectives;
    const cmd = { type: "act", action: "interact", target: relay.position } as const;
    const [mara, iven] = battle.units;
    mara.position = relay.position;
    battle.pressure = 4;
    expect(transition(battle, cmd, standard).state.objectives[0].progress).toBe(1);
    iven.position = { x: 7, y: 1 };
    iven.ready = false;
    const first = transition(battle, cmd, standard);
    expect(first.message).toContain("Iven");
    expect(first.state.objectives[0].progress).toBe(2);
    expect(first.state.pressure).toBe(2);
    expect(activeLock(first.state)).toBeTruthy();
    const second = transition(first.state, cmd, standard).state;
    expect(second.objectives[0].progress).toBe(3);
    expect(second.pressure).toBe(1);
    expect(activeLock(second)).toBeNull();
    iven.vitality = 0;
    expect(transition(battle, cmd, standard).state.objectives[0].progress).toBe(1);
  });

  it("allows either drum first but needs both to run the Quiet Map", () => {
    const battle = start(5);
    const [north, south, transmit] = battle.objectives;
    function tryTask(target: typeof north.position) {
      battle.units[0].position = target;
      return transition(battle, { type: "act", action: "interact", target }, standard);
    }
    expect(tryTask(south.position).legal).toBe(true);
    expect(tryTask(north.position).legal).toBe(true);
    south.progress = south.needed;
    expect(tryTask(transmit.position).message).toContain(north.name);
    north.progress = north.needed;
    expect(tryTask(transmit.position).legal).toBe(true);
  });
  it("forecasts the lock pulse and stops it only when Renn's lock is disabled", () => {
    const battle = start(8);
    battle.units = battle.units.slice(0, 1);
    battle.pressure = 7;
    expect(endOutlook(battle, standard).outcome).toBe("lost");
    const lock = battle.objectives.find((o) => o.id === "renn")!;
    lock.progress = lock.needed;
    expect(endOutlook(battle, standard).outcome).toBe("playing");
  });
});

describe("the kitchen switch", () => {
  it.each([3, 7])("lets workers trade places after a gap in mission %i", (mission) => {
    let battle = start(mission);
    const line = battle.objectives[2];
    expect(line.position).toEqual({ x: 9, y: 7 });
    expect(line.needed).toBe(mission === 3 ? 2 : 3);
    battle.units = battle.units.slice(0, 2);
    battle.units[0].position = line.position;
    battle.units[1].ready = false;
    battle = transition(battle, { type: "end" }, standard).state;
    expect(battle.objectives[2].progress).toBe(1);
    const firstCall = logText(battle, latestRadio(battle)!);
    expect(firstCall).toContain(mission === 3 ? "hear you" : "First boat");
    battle.units[0].position = { x: 7, y: 7 };
    function finishRound() {
      for (const unit of battle.units) {
        battle = transition(battle, { type: "select", unitId: unit.id }, standard).state;
        battle = transition(battle, { type: "end" }, standard).state;
      }
    }
    finishRound();
    expect(battle.objectives[2].progress).toBe(1);
    expect(logText(battle, latestRadio(battle)!)).toBe(firstCall);
    battle.units[1].position = { x: 8, y: 7 };
    finishRound();
    expect(battle.objectives[2].progress).toBe(2);
    expect(battle.outcome).toBe("playing");
    expect(logText(battle, latestRadio(battle)!)).toContain(mission === 3 ? "Pip" : "Second boat");
    if (mission === 7) {
      finishRound();
      expect(logText(battle, latestRadio(battle)!)).toContain("Three boats");
    }
  });
  it("counts a defended round once after enemy actions, even with two speakers", () => {
    const battle = start(7);
    const mic = battle.objectives[2];
    battle.units = battle.units.slice(0, 2);
    battle.units[0].position = mic.position;
    battle.units[1].position = { x: 10, y: 7 };
    battle.units[1].ready = false;
    expect(
      transition(battle, { type: "act", action: "interact", target: mic.position }, standard).legal
    ).toBe(false);
    expect(endOutlook(battle, standard).changes).toContain("Ferries across · 1/3 rounds");
    expect(transition(battle, { type: "end" }, standard).state.objectives[2].progress).toBe(1);
    expect(mic.progress).toBe(0);
  });
  it("warns of a missed crossing when the last attack drops the only speaker", () => {
    const battle = start(7);
    battle.round = 5;
    const [mara, iven] = battle.units;
    mara.position = battle.objectives[2].position;
    mara.vitality = 1;
    iven.ready = false;
    battle.units = [mara, iven, createUnit("retrieval-officer", "officer", { x: 10, y: 7 })];
    declareIntents(battle);
    const preview = endOutlook(battle, standard);
    expect(preview.outcome).toBe("lost");
    expect(preview.changes.join(" ")).toContain("hold the line");
    expect(transition(battle, { type: "end" }, standard).state.outcome).toBe("lost");
  });
});
it("preserves the first lesson and changes later time limits on both sides of Standard", () => {
  expect(difficulties.map((d) => deadline(1, d))).toEqual([7, 7, 7]);
  expect(difficulties.map((d) => deadline(5, d))).toEqual([9, 7, 6]);
  expect(difficulties.map((d) => optionalDeadline(start(5), d))).toEqual([9, 7, 5]);
});
