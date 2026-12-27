import { describe, expect, it } from "vitest";
import { encounters } from "../content/encounters";
import { transition } from "./actions";
import { coverFor } from "./board";
import { deploy, difficulties, dispatch, newSession } from "./campaign";
import { declareIntents, resolveEnemy } from "./intents";
import { isPatrol } from "./objectives";
import { latestRadio, logText } from "./radio";
import { endOutlook } from "./outlook";
import type { Battle, Point } from "./types";
import { createUnit } from "./units";

const standard = difficulties[1];
function start(mission: number, story: string[] = []) {
  const session = deploy({ ...newSession(), mission, story });
  return dispatch(session, { type: "select", unitId: "mara" }).battle!;
}
const task = (battle: Battle, id: string) => battle.objectives.find((entry) => entry.id === id)!;
const crewOnly = (battle: Battle) => battle.units.filter((unit) => unit.side === "crew");
const interact = (battle: Battle, target: Point) =>
  transition(battle, { type: "act", action: "interact", target }, standard);

/** Everyone still ready ends their activation. */
function finishRound(battle: Battle) {
  const { round } = battle;
  while (battle.round === round && battle.outcome === "playing") {
    if (!battle.activeId) {
      const unitId = battle.units.find((unit) => unit.side === "crew" && unit.ready)!.id;
      battle = transition(battle, { type: "select", unitId }, standard).state;
    }
    battle = transition(battle, { type: "end" }, standard).state;
  }
  return battle;
}

describe("contested ground", () => {
  it("stops work until the opponent is moved, defeated or jammed", () => {
    const battle = start(1);
    const survey = task(battle, "survey");
    battle.units[0].position = survey.position;
    const officer = createUnit("retrieval-officer", "guard", { x: 4, y: 3 });
    battle.units = [...crewOnly(battle), officer];
    expect(interact(battle, survey.position).message).toContain("blocks this marker");
    officer.conditions.push("jammed");
    expect(interact(battle, survey.position).legal).toBe(true);
    officer.conditions = [];
    officer.vitality = 0;
    expect(interact(battle, survey.position).legal).toBe(true);
  });

  it("holds a line only while a worker stands there without an opponent", () => {
    const battle = start(3);
    const line = task(battle, "house-c");
    battle.units = crewOnly(battle);
    battle.units[0].position = line.position;
    const held = finishRound(battle);
    expect(task(held, "house-c").progress).toBe(1);
    expect(logText(held, latestRadio(held)!)).toContain("hear you");
    // The engineer never attacks, so only the rule about standing there is tested.
    const other = structuredClone(battle);
    other.units.push(createUnit("lock-engineer", "engineer", { x: 10, y: 7 }));
    declareIntents(other);
    expect(task(finishRound(other), "house-c").progress).toBe(0);
  });
});

describe("progress brings the next wave", () => {
  it("announces who is coming and where, then lands them at the start of the next round", () => {
    const battle = start(1);
    const survey = task(battle, "survey");
    battle.units = crewOnly(battle);
    battle.units[0].position = survey.position;
    const after = interact(battle, survey.position).state;
    expect(after.called).toEqual(["survey"]);
    expect(after.incoming).toMatchObject([{ round: 2, post: { position: { x: 7, y: 1 } } }]);
    const next = finishRound(after);
    expect(next.round).toBe(2);
    expect(next.incoming).toEqual([]);
    expect(next.units.filter((unit) => unit.side === "enemy")).toHaveLength(1);
  });

  it("keeps the arrival promise for waves earned at round end", () => {
    const battle = start(3);
    battle.units = crewOnly(battle);
    battle.units[0].position = task(battle, "house-c").position;
    const next = finishRound(battle);
    expect(next.called).toContain("house-c.1");
    expect(next.units.some((unit) => unit.id.startsWith("house-c.1"))).toBe(true);
  });

  it("never leaves an empty board with work to walk to", () => {
    const battle = start(1);
    const last = battle.units.find((unit) => unit.side === "enemy")!;
    battle.units = [...crewOnly(battle), { ...last, vitality: 1, position: { x: 2, y: 2 } }];
    const after = transition(
      battle,
      { type: "act", action: "strike", target: { x: 2, y: 2 } },
      standard
    ).state;
    expect(task(after, "survey").progress).toBe(1);
    expect(after.incoming.length).toBeGreaterThan(0);
  });

  it("limits the board to six opponents and keeps the rest waiting", () => {
    const battle = start(8);
    const { units } = encounters[8].waves[0];
    battle.incoming = units.map((post, i) => ({ id: `extra-${i}`, post, round: 2 }));
    const next = finishRound(battle);
    const standing = next.units.filter((unit) => unit.side === "enemy" && unit.vitality > 0);
    expect(standing.length).toBeLessThanOrEqual(6);
    expect(next.incoming.filter((entry) => !isPatrol(entry))).toHaveLength(units.length);
  });
});

describe("shared work", () => {
  it("lets an ally who already acted help from an adjacent tile, with exact pressure relief", () => {
    const battle = start(6);
    const relay = task(battle, "relay-a");
    const [mara, iven] = battle.units;
    battle.units = [...crewOnly(battle), createUnit("surveyor", "far", { x: 14, y: 8 })];
    mara.position = relay.position;
    battle.pressure = 4;
    expect(task(interact(battle, relay.position).state, "relay-a").progress).toBe(1);
    iven.position = { x: 8, y: 1 };
    iven.ready = false;
    const first = interact(battle, relay.position);
    expect(first.message).toContain("Iven");
    expect(task(first.state, "relay-a").progress).toBe(2);
    expect(first.state.pressure).toBe(2);
  });

  it("allows one attack for each activation", () => {
    const battle = start(1);
    const target = battle.units.find((unit) => unit.side === "enemy")!;
    target.position = { x: 2, y: 2 };
    target.vitality = 9;
    const shot = { type: "act", action: "strike", target: target.position } as const;
    const first = transition(battle, shot, standard);
    expect(first.legal).toBe(true);
    expect(transition(first.state, shot, standard).message).toContain("One attack");
  });
});

describe("things worth protecting", () => {
  it("runs the model only after both records, and loses if it is smashed", () => {
    const battle = start(5);
    const transmit = task(battle, "transmit");
    for (const id of ["record-a", "record-b"]) task(battle, id).progress = task(battle, id).needed;
    const rig = createUnit("linebreaker-rig", "rig", { x: 9, y: 4 });
    Object.assign(rig, { assignment: "contest", goal: "transmit" });
    battle.units = [...crewOnly(battle), rig];
    declareIntents(battle);
    expect(battle.intents[0].action).toBe("sabotage");
    transmit.integrity = 1;
    resolveEnemy(battle, rig);
    expect(transmit.integrity).toBe(0);
    battle.activeId = "mara";
    expect(transition(battle, { type: "end" }, standard).state.outcome).toBe("lost");
  });

  it("makes the crew catch an anchor again when its line is broken", () => {
    const battle = start(8);
    const anchor = task(battle, "anchor-a");
    anchor.progress = anchor.needed;
    anchor.integrity = 1;
    const officer = createUnit("retrieval-officer", "cutter", { x: 4, y: 2 });
    Object.assign(officer, { assignment: "contest", goal: "anchor-a" });
    battle.units = [...crewOnly(battle), officer];
    declareIntents(battle);
    resolveEnemy(battle, officer);
    expect(anchor).toMatchObject({ progress: 0, integrity: 3 });
    expect(battle.outcome).toBe("playing");
  });

  it("rolls the tram two tiles a round until an opponent stands on the line", () => {
    const battle = start(7);
    const tram = task(battle, "relay-b");
    battle.units = [...crewOnly(battle), createUnit("lock-engineer", "blocker", { x: 9, y: 4 })];
    battle.units[0].position = { x: 5, y: 4 };
    declareIntents(battle);
    const launched = interact(battle, tram.position).state;
    expect(task(launched, "relay-b").progress).toBe(1);
    const rolling = finishRound(launched);
    expect(task(rolling, "relay-b").position).toEqual({ x: 8, y: 4 });
    expect(task(finishRound(rolling), "relay-b").position).toEqual({ x: 8, y: 4 });
  });
});

describe("named targets", () => {
  it("shields Renn's team until all three anchors are caught", () => {
    const battle = start(8);
    const target = battle.units.find((unit) => unit.goal === "renn")!;
    battle.units[0].position = { x: target.position.x, y: target.position.y - 1 };
    const shot = { type: "act", action: "strike", target: target.position } as const;
    expect(transition(battle, shot, standard).message).toContain("protected until");
    for (const id of ["anchor-a", "anchor-b", "anchor-c"]) task(battle, id).progress = 2;
    expect(transition(battle, shot, standard).legal).toBe(true);
  });

  it("loses the winch when its carrier reaches the ship", () => {
    const battle = start(1);
    const runner = battle.units.find((unit) => unit.assignment === "flee")!;
    runner.position = { x: 14, y: 2 };
    declareIntents(battle);
    resolveEnemy(battle, runner);
    expect(task(battle, "equipment").failed).toBe(true);
    expect(battle.units).not.toContain(runner);
  });
});

it("stops the clock when nobody is driving it", () => {
  const battle = start(6);
  battle.pressure = standard.pressureLimit - 1;
  battle.units = battle.units.filter(
    (unit) => unit.side === "crew" || unit.template === "lock-engineer"
  );
  declareIntents(battle);
  expect(endOutlook(battle, standard).outcome).toBe("lost");
  for (const unit of battle.units) if (unit.side === "enemy") unit.conditions.push("jammed");
  expect(endOutlook(battle, standard).outcome).toBe("playing");
});

it("counts a defended round once, after enemy actions, even with two speakers", () => {
  const battle = start(7);
  const line = task(battle, "relay-c");
  battle.units = crewOnly(battle).slice(0, 2);
  battle.units[0].position = line.position;
  battle.units[1].position = { x: 14, y: 7 };
  battle.units[1].ready = false;
  expect(interact(battle, line.position).legal).toBe(false);
  expect(endOutlook(battle, standard).changes).toContain(`${line.name} · 1/3`);
  const after = transition(battle, { type: "end" }, standard).state;
  expect(task(after, "relay-c").progress).toBe(1);
  expect(line.progress).toBe(0);
});

it("starts the market gate officer behind the brace carrier's shield", () => {
  const battle = start(1);
  const [carrier, officer] = battle.units.filter((unit) => unit.goal === "exit");
  expect(carrier.template).toBe("brace-carrier");
  expect(coverFor(battle, officer)).toBe(1);
});
