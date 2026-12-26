import { choices, start } from "./progression";
import { activation } from "./trials/plan";
import { describe, expect, it, vi } from "vitest";
import { transition } from "./actions";
import { pathTo, setTile } from "./board";
import { advance, debrief, deploy, dispatch, newSession, rewind } from "./campaign";
import { describeIntent } from "./intents";
import { checkOutcome, displacement, shiftPoint } from "./turns";
import type { Battle, Session } from "./types";
import { encounters } from "../content/encounters";
import { parseSession } from "../storage/validate";

vi.mock("../../campaign-release", () => ({ episodeEnd: "aftershape" }));

function encounter(mission = 2): Session {
  return deploy({ ...newSession(), mission });
}

function battleOf(session: Session): Battle {
  if (!session.battle) throw new Error("Expected deployed battle");
  return session.battle;
}

describe("deterministic commands", () => {
  it("rejects unreachable moves without mutating the source or spending AP", () => {
    const session = dispatch(encounter(), { type: "select", unitId: "mara" });
    const battle = battleOf(session);
    const before = JSON.stringify(battle);
    const result = transition(
      battle,
      { type: "act", action: "move", target: { x: 0, y: 0 } },
      session.difficulty
    );
    expect(result.legal).toBe(false);
    expect(result.state).toBe(battle);
    expect(JSON.stringify(battle)).toBe(before);
  });

  it("commits exactly the state shown by a preview", () => {
    const session = dispatch(encounter(), { type: "select", unitId: "iven" });
    const command = { type: "act", action: "move", target: { x: 4, y: 3 } } as const;
    const preview = transition(battleOf(session), command, session.difficulty);
    expect(preview.legal).toBe(true);
    expect(dispatch(session, command).battle).toEqual(preview.state);
    expect(preview.state.ap).toBe(1);
  });

  it("blocks attacks through walls and applies cover, Guard and Marked exactly", () => {
    const session = dispatch(encounter(), { type: "select", unitId: "mara" });
    const battle = battleOf(session);
    const target = battle.units.find((unit) => unit.side === "enemy")!;
    target.position = { x: 3, y: 2 };
    target.guard = 1;
    target.conditions = ["marked"];
    const command = { type: "act", action: "strike", target: target.position } as const;
    const result = transition(battle, command, session.difficulty);
    expect(result.legal).toBe(true);
    expect(result.state.units.find((unit) => unit.id === target.id)?.vitality).toBe(1);
    expect(result.state.units.find((unit) => unit.id === target.id)?.conditions).toEqual([]);
    setTile(battle, { x: 2, y: 2 }, "#");
    expect(transition(battle, command, session.difficulty).legal).toBe(false);
  });

  it("retains Guard on zero damage and consumes it on the first damaging strike", () => {
    const session = dispatch(encounter(), { type: "select", unitId: "mara" });
    const battle = battleOf(session);
    const target = battle.units.find((unit) => unit.side === "enemy")!;
    target.position = { x: 2, y: 2 };
    target.armor = 8;
    target.guard = 1;
    const result = transition(
      battle,
      { type: "act", action: "strike", target: target.position },
      session.difficulty
    );
    expect(result.state.units.find((unit) => unit.id === target.id)?.guard).toBe(1);
  });

  it("rewinds enemy consequences and preserves the rewind budget across serialization", () => {
    const original = encounter();
    let session = dispatch(original, { type: "select", unitId: "mara" });
    session = dispatch(session, { type: "act", action: "guard", target: { x: 1, y: 2 } });
    session = dispatch(session, { type: "end" });
    const restored = rewind(JSON.parse(JSON.stringify(session)));
    expect(restored.battle).toEqual(original.battle);
    expect(restored.rewindsUsed).toBe(1);
    expect(rewind(restored)).toBe(restored);
  });
});

describe("intent and round boundaries", () => {
  it("falls back to visible Guard when a declared path is blocked", () => {
    const session = encounter(1);
    const battle = battleOf(session);
    const plan = battle.intents[0];
    expect(plan.path.length).toBeGreaterThan(0);
    const hero = battle.units[0];
    hero.position = plan.path[0];
    expect(describeIntent(battle, plan)).toContain("path blocked");
    const selected = dispatch(session, { type: "select", unitId: hero.id });
    const resolved = dispatch(selected, { type: "end" });
    expect(battleOf(resolved).units.find((unit) => unit.id === plan.unitId)?.guard).toBe(1);
    expect(battleOf(resolved).units[0].vitality).toBe(hero.vitality);
  });

  it("starts each scheduled upper passage closed and leaves the epilogue open", () => {
    encounters.forEach((encounterDefinition, index) => {
      const battle = battleOf(encounter(index));
      expect(battle.tiles[1][5]).toBe(encounterDefinition.shiftRound ? "#" : ".");
    });
  });

  it("advances peaceful rounds and performs the previewed displacement", () => {
    let session = encounter(0);
    const battle = battleOf(session);
    battle.round = encounters[0].shiftRound - 1;
    battle.units[0].position = shiftPoint(battle);
    const destination = displacement(battle);
    expect(destination).not.toBeNull();
    for (const unit of battle.units) {
      session = dispatch(session, { type: "select", unitId: unit.id });
      session = dispatch(session, { type: "end" });
    }
    expect(battleOf(session).round).toBe(encounters[0].shiftRound);
    expect(battleOf(session).tiles[1][5]).toBe(".");
    expect(battleOf(session).shifted).toBe(true);
    expect(battleOf(session).units[0].position).toEqual(destination);
  });

  it("keeps a threshold open when every displacement destination is occupied", () => {
    let session = encounter(0);
    const battle = battleOf(session);
    battle.round = encounters[0].shiftRound - 1;
    battle.units[0].position = shiftPoint(battle);
    battle.units[1].position = { x: 6, y: 4 };
    battle.units[2].position = { x: 4, y: 4 };
    expect(displacement(battle)).toBeNull();
    for (const unit of battle.units) {
      session = dispatch(session, { type: "select", unitId: unit.id });
      session = dispatch(session, { type: "end" });
    }
    expect(battleOf(session).tiles[4][5]).toBe("+");
  });

  it("lets the crew hear Eni first without racing a timer", () => {
    const session = dispatch(encounter(4), { type: "select", unitId: "mara" });
    const battle = battleOf(session);
    battle.units[0].position = { x: 10, y: 5 };
    const visit = dispatch(session, {
      type: "act",
      action: "interact",
      target: { x: 10, y: 6 },
    }).battle!;
    expect(visit.log.join(" ")).toContain("hold still");
    expect(visit.objectives[2].progress).toBe(visit.objectives[2].needed);
    expect(visit.objectives[0].progress).toBe(0);
  });
  it("respects lock failure", () => {
    const session = encounter(6);
    const battle = battleOf(session);
    battle.pressure = 8;
    checkOutcome(battle, session.difficulty);
    expect(battle.outcome).toBe("lost");
  });
});

describe("campaign progression", () => {
  it("applies assistance to the finale without removing required anchors", () => {
    const battle = battleOf(
      deploy({
        ...newSession(),
        mission: 8,
        story: ["winch=saved", "wreck=rammed", "enemy=spared"],
      })
    );
    expect(
      battle.objectives.filter((task) => task.id.startsWith("anchor")).map((task) => task.needed)
    ).toEqual([1, 1, 1]);
    expect(battle.objectives.find((task) => task.id === "passage")?.progress).toBe(1);
    expect(battle.units.find((unit) => unit.template === "field-coordinator")?.surrendered).toBe(
      true
    );
    expect(battle.outcome).toBe("playing");
  });

  it("does not allow progress or story flags without winning and selecting an authored choice", () => {
    const session = encounter();
    expect(debrief(session)).toBe(session);
    expect(advance(session, "shared-repair")).toBe(session);
  });

  it("validates every authored spawn and routes to every objective", () => {
    for (let mission = 0; mission < 10; mission += 1) {
      const battle = battleOf(encounter(mission));
      for (const unit of battle.units)
        expect(battle.tiles[unit.position.y][unit.position.x]).not.toBe("#");
      const crew = battle.units[0];
      battle.units = [crew];
      for (const objective of battle.objectives)
        expect(pathTo(battle, crew, objective.position, 100)).not.toBeNull();
      if (encounters[mission].shiftRound) {
        setTile(battle, shiftPoint(battle), "#");
        setTile(battle, { x: 5, y: 1 }, ".");
        for (const objective of battle.objectives)
          expect(pathTo(battle, crew, objective.position, 100)).not.toBeNull();
      }
    }
  });
});

function readUntil(session: Session, ready: (s: Session) => boolean) {
  for (let i = 0; i < 60; i += 1) {
    if (ready(session)) return session;
    const next = advance(session, choices(session)[0]?.sets);
    expect(next).not.toBe(session);
    session = parseSession(JSON.stringify(next));
  }
  throw Error("The authored story did not reach the expected stage.");
}

describe("authored campaign completion", () => {
  it("finishes a continuous campaign while round-tripping every activation through the save boundary", () => {
    let session = start(newSession());
    for (let mission = 0; mission < 10; mission += 1) {
      session = readUntil(session, (s) => s.stage === "briefing" && !s.reading);
      session = deploy(session);
      for (let turn = 0; turn < 48 && battleOf(session).outcome === "playing"; turn += 1) {
        session = parseSession(JSON.stringify(activation(session)));
      }
      expect(battleOf(session).outcome, `Mission ${mission}`).toBe("won");
      session = readUntil(debrief(session), (s) => s.stage !== "debrief");
      expect(session.stage).toBe(mission < 9 ? "interlude" : "ending");
      expect(deploy(session)).toBe(session);
    }
    expect(session.stage).toBe("ending");
    expect(session.completed).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it.each(["mara", "iven", "sela", "tarn", "nera"])(
    "completes the finale with %s omitted from deployment",
    (omitted) => {
      const roster = ["mara", "iven", "sela", "tarn", "nera"].filter((id) => id !== omitted);
      let session = deploy({ ...newSession(), mission: 8, roster });
      for (let turn = 0; turn < 48 && battleOf(session).outcome === "playing"; turn += 1)
        session = activation(session, { fixedOrder: true });
      expect(battleOf(session).outcome, battleOf(session).log.join("\n")).toBe("won");
    }
  );
  it.each(Array.from({ length: 10 }, (_, index) => index))(
    "mission %i can be completed through legal commands on Standard",
    (mission) => {
      let session = encounter(mission);
      for (let turn = 0; turn < 48 && battleOf(session).outcome === "playing"; turn += 1)
        session = activation(session, { fixedOrder: mission === 8 });
      const battle = battleOf(session);
      expect(
        battle.outcome,
        `Mission ${mission}, round ${battle.round}: ${battle.log.join("\n")}`
      ).toBe("won");
    }
  );
});

describe("encounter routes", () => {
  it.each([1, 2, 3, 5, 6, 7])(
    "can complete the optional goal and still win mission %i",
    (mission) => {
      let session = encounter(mission);
      for (let turn = 0; turn < 48 && battleOf(session).outcome === "playing"; turn++)
        session = activation(session, { optional: true });
      const battle = battleOf(session);
      const optional = battle.objectives.find((task) => task.optional)!;
      expect(optional.progress).toBe(optional.needed);
      expect(battle.outcome).toBe("won");
      expect(debrief(session).story).toContain(optional.flag);
    }
  );

  it.each([6, 7, 8, 9])("supports all rosters with earned skills in mission %i", (mission) => {
    const heroes = ["mara", "iven", "sela", "tarn", "nera"];
    const completed = Array.from({ length: mission }, (_, i) => i);
    for (const omitted of heroes) {
      const roster = heroes.filter((id) => id !== omitted);
      let session = deploy({ ...newSession(), mission, roster, completed });
      for (let turn = 0; turn < 48 && battleOf(session).outcome === "playing"; turn++)
        session = activation(session, { fightFirst: mission === 8 });
      expect(battleOf(session).outcome, `omitted ${omitted}`).toBe("won");
    }
  });
});
