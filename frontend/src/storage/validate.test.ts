import { describe, expect, it } from "vitest";
import { debrief, deploy, dispatch, newSession, rewind } from "../game/campaign";
import type { Session } from "../game/types";
import { eventCall, latestRadio, logText, radioParts } from "../game/radio";
import { createUnit } from "../game/units";
import { parseSession } from "./validate";

describe("local save boundary", () => {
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
  it("rejects anyone standing beyond the edge of a smaller board", () => {
    const session = deploy(newSession());
    session.battle!.units[0].position = { x: 13, y: 2 };
    expect(() => parseSession(JSON.stringify(session))).toThrow("inconsistent");
  });
  it.each([1, 6, 7, 8])("restarts mission %i when it was saved on the smaller board", (mission) => {
    const completed = Array.from({ length: mission }, (_, i) => i);
    const session = deploy({ ...newSession(), mission, completed });
    expect(parseSession(JSON.stringify(session))).toEqual(session);
    session.battle!.tiles = session.battle!.tiles.slice(0, 9).map((row) => row.slice(0, 12));
    const resumed = parseSession(JSON.stringify(session));
    expect(resumed).toMatchObject({ stage: "briefing", mission, completed, battle: null });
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

/** Rewrite a current battle in the shape used before objectives became fights. */
function earlierRules(session: Session) {
  const saved = JSON.parse(JSON.stringify(session));
  const { waveDelay, waveExtra, pressureLimit, ...difficulty } = saved.difficulty;
  saved.difficulty = { ...difficulty, reinforcementDelay: 0, optionalRounds: 0 };
  for (const battle of [saved.battle, saved.checkpoint].filter(Boolean)) {
    delete battle.incoming;
    delete battle.called;
    delete battle.ground;
    battle.reinforcementsArrived = false;
    for (const task of battle.objectives)
      for (const k of ["kind", "integrity", "failed"]) delete task[k];
  }
  expect([waveDelay, waveExtra, pressureLimit]).toEqual([0, 0, 8]);
  return saved;
}
const midway = (mission: number, story: string[] = []) =>
  deploy({
    ...newSession(),
    mission,
    story,
    completed: Array.from({ length: mission }, (_, i) => i),
  });

describe("saves from the earlier rules", () => {
  it("returns an unfinished mission from the earlier rules to its briefing", () => {
    const old = earlierRules(
      dispatch(midway(5, ["passage=yes"]), { type: "select", unitId: "mara" })
    );
    const resumed = parseSession(JSON.stringify(old));
    expect(resumed).toMatchObject({
      stage: "briefing",
      mission: 5,
      battle: null,
      checkpoint: null,
    });
    expect(resumed.completed).toEqual([0, 1, 2, 3, 4]);
    expect(resumed.story).toEqual(["passage=yes"]);
    expect(resumed.difficulty).toEqual(newSession().difficulty);
    expect(parseSession(JSON.stringify(resumed))).toEqual(resumed);
    expect(deploy(resumed).battle!.incoming).toEqual([]);
  });
  it("keeps a mission that was already won under the earlier rules", () => {
    const won = midway(3);
    won.battle!.outcome = "won";
    const resumed = parseSession(JSON.stringify(earlierRules(won)));
    expect(resumed.battle!.outcome).toBe("won");
    expect(debrief(resumed).stage).toBe("debrief");
  });
  it("remembers pilots spared in the old escort", () => {
    const old = midway(4, ["passage=yes"]);
    const pilot = createUnit("departure-auxiliary", "enemy-0", { x: 4, y: 3 });
    pilot.surrendered = true;
    old.battle!.units.push(pilot);
    const saved = { ...earlierRules(old), version: 1, flags: ["open-passage"] };
    const resumed = parseSession(JSON.stringify(saved));
    expect(resumed.story).toEqual(["passage=yes", "iven=sails", "enemy=spared"]);
    expect(resumed.stage).toBe("briefing");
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
  expect(loaded.battle!.incoming).toHaveLength(2);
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
  expect(before.battle!.incoming).toHaveLength(0);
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
