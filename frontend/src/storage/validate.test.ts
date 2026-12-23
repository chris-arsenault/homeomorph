import { describe, expect, it } from "vitest";
import { deploy, dispatch, newSession } from "../game/campaign";
import { createUnit } from "../game/units";
import { parseSession } from "./validate";

describe("local save boundary", () => {
  it("carries completed stops and help from the old escort into the truce", () => {
    const old = deploy({
      ...newSession(),
      mission: 4,
      completed: [0, 1, 2, 3],
      flags: ["open-passage"],
    });
    const battle = old.battle!;
    battle.units.push(createUnit("departure-auxiliary", "enemy-0", { x: 4, y: 3 }));
    battle.objectives[0].progress = 1;
    battle.objectives[1].needed = 3;
    battle.objectives[1].progress = 2;
    Object.assign(battle.objectives[3], { optional: true, progress: 1, flag: "mercy" });
    const active = dispatch(old, { type: "select", unitId: "mara" });
    const resumed = parseSession(JSON.stringify(active));
    expect(resumed.flags).toEqual(["open-passage", "mercy"]);
    expect(resumed.battle!.units).toHaveLength(4);
    expect(resumed.battle!.objectives.map((o) => o.progress)).toEqual([1, 0, 0, 1]);
    expect(resumed.checkpoint).toBeNull();
    expect(parseSession(JSON.stringify(resumed))).toEqual(resumed);
    battle.outcome = "won";
    expect(parseSession(JSON.stringify(old)).battle!.outcome).toBe("won");
  });
  it("can resume an unfinished deployment selection", () => {
    const session = { ...newSession(), roster: ["mara", "iven", "sela"] };
    expect(parseSession(JSON.stringify(session))).toEqual(session);
  });
  it("rejects overlapping standing units and enemy templates in the player roster", () => {
    const session = deploy(newSession());
    if (!session.battle) throw new Error("Expected battle");
    session.battle.units[1].position = session.battle.units[0].position;
    expect(() => parseSession(JSON.stringify(session))).toThrow("inconsistent");
    session.battle.units[1].position = { x: 1, y: 3 };
    session.battle.units[0].template = "retrieval-officer";
    expect(() => parseSession(JSON.stringify(session))).toThrow("inconsistent");
  });
  it("round-trips active play and the activation checkpoint", () => {
    const session = dispatch(deploy(newSession()), { type: "select", unitId: "mara" });
    expect(parseSession(JSON.stringify(session))).toEqual(session);
  });
  it("rejects unknown versions instead of interpreting future data", () => {
    expect(() => parseSession(JSON.stringify({ ...newSession(), version: 2 }))).toThrow(
      "unsupported version"
    );
  });
  it("rejects malformed JSON, missing fields, invalid coordinates and missing objectives", () => {
    expect(() => parseSession("{")).toThrow();
    expect(() => parseSession("{}")).toThrow();
    const session = deploy(newSession());
    if (!session.battle) throw new Error("Expected battle");
    session.battle.units[0].position = { x: -1, y: 0 };
    expect(() => parseSession(JSON.stringify(session))).toThrow();
    session.battle.units[0].position = { x: 1, y: 2 };
    session.battle.objectives = [];
    expect(() => parseSession(JSON.stringify(session))).toThrow("inconsistent");
  });
  it("rejects impossible progression and skills belonging to another character", () => {
    expect(() => parseSession(JSON.stringify({ ...newSession(), mission: 8 }))).toThrow(
      "inconsistent"
    );
    expect(() =>
      parseSession(JSON.stringify({ ...newSession(), skills: { mara: ["iven-angle-found"] } }))
    ).toThrow("inconsistent");
  });
});

describe("intermission saves", () => {
  it("accepts old briefings as they were and rejects a comic before the prologue", () => {
    const saved = { ...newSession(), mission: 1, completed: [0], flags: ["careful-routes"] };
    expect(parseSession(JSON.stringify(saved))).toEqual(saved);
    expect(() => parseSession(JSON.stringify({ ...newSession(), stage: "interlude" }))).toThrow(
      "inconsistent"
    );
  });
});
