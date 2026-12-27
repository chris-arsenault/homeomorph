import { describe, expect, it } from "vitest";
import { deploy, dispatch, newSession, rewind } from "../game/campaign";
import { eventCall, latestRadio, logText, radioParts } from "../game/radio";
import { createUnit } from "../game/units";
import { parseSession } from "./validate";

describe("local save boundary", () => {
  it("carries completed stops and help from the old escort into the truce", () => {
    const old = deploy({
      ...newSession(),
      mission: 4,
      completed: [0, 1, 2, 3],
      story: ["passage=yes"],
    });
    const battle = old.battle!;
    battle.units.push(createUnit("departure-auxiliary", "enemy-0", { x: 4, y: 3 }));
    battle.objectives[0].progress = 1;
    battle.objectives[1].needed = 3;
    battle.objectives[1].progress = 2;
    Object.assign(battle.objectives[3], { optional: true, progress: 1, flag: "mercy" });
    const active = dispatch(old, { type: "select", unitId: "mara" });
    const resumed = parseSession(
      JSON.stringify({ ...active, version: 1, flags: ["open-passage"] })
    );
    expect(resumed.story).toEqual(["passage=yes", "iven=sails", "enemy=spared"]);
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
    expect(() => parseSession(JSON.stringify({ ...newSession(), version: 3 }))).toThrow(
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
  it("retains finds, their sites, and heard banter across the manuscript import", () => {
    const old = {
      ...newSession(),
      found: ["at-yard", "at-label"],
      placements: { "before-the-turn.notice": "at-yard", "before-the-turn.field": "at-label" },
      chatter: { 0: "at-steps" },
    };
    const loaded = parseSession(JSON.stringify(old));
    expect(loaded.found).toEqual(["depot-chalkboard", "a-brass-luggage-tag"]);
    expect(loaded.placements).toEqual({
      "before-the-turn.notice": "depot-chalkboard",
      "before-the-turn.field": "a-brass-luggage-tag",
    });
    expect(loaded.chatter).toEqual({ 0: "counting" });
    expect(parseSession(JSON.stringify(loaded))).toEqual(loaded);
  });
  it("accepts old briefings as they were and rejects a comic before the prologue", () => {
    const saved = { ...newSession(), mission: 1, completed: [0], story: ["wall=opened"] };
    expect(parseSession(JSON.stringify(saved))).toEqual(saved);
    expect(() => parseSession(JSON.stringify({ ...newSession(), stage: "interlude" }))).toThrow(
      "inconsistent"
    );
  });
});

it("refreshes old task labels and rewinds the radio with the work", () => {
  const start = dispatch(deploy(newSession()), { type: "select", unitId: "mara" });
  const target = { x: 3, y: 2 };
  const moved = dispatch(start, { type: "act", action: "move", target });
  expect(latestRadio(moved.battle!)).toBeUndefined();
  const braced = dispatch(moved, { type: "act", action: "interact", target });
  const saved = JSON.stringify(braced).replaceAll("Brace the west rail", "Inspect the threshold");
  const loaded = parseSession(saved);
  const call = latestRadio(loaded.battle!)!;
  expect(logText(loaded.battle!, call)).toContain("grease these bolts");
  expect(logText(loaded.battle!, call)).toContain("two officers");
  expect(
    typeof call !== "string" &&
      radioParts(loaded.battle!, call)
        .slice(0, 3)
        .map((part) => part.speaker)
  ).toEqual(["tarn", "iven", "tarn"]);
  expect(loaded.battle!.intents).toHaveLength(2);
  expect(loaded.battle!.objectives[0]).toMatchObject({
    name: "Brace the west rail",
    progress: 1,
  });
  const before = rewind(loaded);
  expect(before.battle!.objectives[0]).toMatchObject({
    name: "Brace the west rail",
    progress: 0,
  });
  expect(latestRadio(before.battle!)).toBeUndefined();
  expect(before.battle!.units.filter((u) => u.side === "enemy")).toHaveLength(0);
  expect(before.battle!.intents).toHaveLength(0);
});

it("recovers the speaker turns from a matching legacy radio log", () => {
  const session = deploy(newSession());
  const battle = session.battle!;
  const west = eventCall(battle, "west")!;
  battle.log.push(`Radio · ${logText(battle, west)}`);
  const loaded = parseSession(JSON.stringify(session));
  expect(latestRadio(loaded.battle!)).toEqual(west);
});
