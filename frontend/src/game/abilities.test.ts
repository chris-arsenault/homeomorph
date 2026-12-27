import { describe, expect, it } from "vitest";
import { transition } from "./actions";
import { condition, strike, updateTethers } from "./board";
import { deploy, dispatch, newSession } from "./campaign";
import { declareIntents, describeIntent, forecastIntents, resolveEnemy } from "./intents";
import type { Battle, Session } from "./types";
import { createUnit } from "./units";

function selected(hero: string): Session & { battle: Battle } {
  const roster = ["mara", "iven", "sela", "tarn", "nera"]
    .filter((id) => id === hero || id !== "tarn")
    .slice(0, 4);
  if (!roster.includes(hero)) roster[3] = hero;
  const session = dispatch(deploy({ ...newSession(), mission: 8, roster }), {
    type: "select",
    unitId: hero,
  });
  if (!session.battle) throw new Error("Expected a mission");
  return { ...session, battle: session.battle };
}

describe("core kits and progression mechanics", () => {
  it("allows surrender only when a human enemy is injured and isolated", () => {
    const session = selected("sela");
    const actor = session.battle.units.find((unit) => unit.id === "sela")!;
    const target = session.battle.units.find((unit) => unit.side === "enemy")!;
    target.position = { x: actor.position.x + 1, y: actor.position.y };
    const command = { type: "act", action: "core2", target: target.position } as const;
    expect(transition(session.battle, command, session.difficulty).legal).toBe(false);
    target.vitality = 2;
    const result = transition(session.battle, command, session.difficulty);
    expect(result.legal).toBe(true);
    expect(result.state.units.find((unit) => unit.id === target.id)?.surrendered).toBe(true);
    expect(target.surrendered).toBe(false);
  });

  it("allows the free post-strike move exactly once per activation", () => {
    const session = selected("iven");
    const actor = session.battle.units.find((unit) => unit.id === "iven")!;
    actor.skills = ["iven-angle-found", "iven-slip-route", "iven-already-gone"];
    const command = { type: "act", action: "skill3", target: { x: 3, y: 4 } } as const;
    expect(transition(session.battle, command, session.difficulty).legal).toBe(false);
    actor.used.push("turn-strike");
    session.battle.ap = 0;
    const result = transition(session.battle, command, session.difficulty);
    expect(result.legal).toBe(true);
    expect(result.state.ap).toBe(0);
    expect(
      transition(result.state, { ...command, target: { x: 2, y: 3 } }, session.difficulty).legal
    ).toBe(false);
  });

  it("bounds Second Plan to one extra activation per mission", () => {
    const session = selected("mara");
    const actor = session.battle.units[0];
    actor.skills = ["mara-clear-order", "mara-hand-signal", "mara-second-plan"];
    const ally = session.battle.units[1];
    ally.ready = false;
    const command = { type: "act", action: "skill3", target: ally.position } as const;
    const result = transition(session.battle, command, session.difficulty);
    expect(result.legal).toBe(true);
    expect(result.state.units[1].ready).toBe(true);
    result.state.units[1].ready = false;
    result.state.ap = 2;
    expect(transition(result.state, command, session.difficulty).legal).toBe(false);
  });

  it("breaks only the damaged drone's tether and also breaks tethers by distance", () => {
    const battle = selected("mara").battle;
    const first = createUnit("restraint-drone", "drone-a", { x: 2, y: 2 });
    const second = createUnit("restraint-drone", "drone-b", { x: 2, y: 3 });
    battle.units.push(first, second);
    const [mara, iven] = battle.units;
    condition(mara, "restrained");
    mara.restraintSource = first.id;
    condition(iven, "restrained");
    iven.restraintSource = second.id;
    strike(battle, mara, first);
    expect(mara.conditions).not.toContain("restrained");
    expect(iven.conditions).toContain("restrained");
    iven.position = { x: 9, y: 7 };
    updateTethers(battle);
    expect(iven.conditions).not.toContain("restrained");
  });
});

describe("enemy forecast", () => {
  it("lets distant enemies advance under a move-and-Guard declaration", () => {
    const battle = selected("mara").battle;
    const enemy = createUnit("retrieval-officer", "advance", { x: 10, y: 7 });
    battle.units = [battle.units[0], enemy];
    declareIntents(battle);
    const plan = battle.intents[0];
    expect(plan.action).toBe("guard");
    expect(plan.path.length).toBeGreaterThan(0);
    resolveEnemy(battle, enemy);
    expect(enemy.position).toEqual(plan.destination);
    expect(enemy.guard).toBe(1);
  });

  it("invalidates the surveyor's fixed aim when the target leaves the marked tile", () => {
    const battle = selected("mara").battle;
    const enemy = createUnit("surveyor", "lane", { x: 4, y: 2 });
    battle.units = [battle.units[0], enemy];
    declareIntents(battle);
    battle.units[0].position = { x: 1, y: 1 };
    expect(describeIntent(battle, battle.intents[0])).toContain("marked tile");
  });

  it("forecasts accumulated Marked and Guard changes in enemy order without mutating play", () => {
    const battle = selected("mara").battle;
    const hero = battle.units[0];
    hero.guard = 1;
    battle.units = [
      hero,
      createUnit("retrieval-officer", "one", { x: 2, y: 2 }),
      createUnit("retrieval-officer", "two", { x: 2, y: 3 }),
    ];
    declareIntents(battle);
    const before = JSON.stringify(battle);
    const predictions = forecastIntents(battle);
    expect(predictions[0].description).toContain("−2 vitality");
    expect(predictions[1].description).toContain("−4 vitality");
    expect(JSON.stringify(battle)).toBe(before);
  });
});

describe("first aid decisions", () => {
  it("spends nothing on a healthy ally and previews only the vitality actually restored", () => {
    const session = selected("sela");
    const { battle, difficulty } = session;
    const sela = battle.units[2];
    const ally = battle.units[3];
    sela.skills = ["sela-field-care"];
    const cmd = { type: "act", action: "assist", target: ally.position } as const;
    expect(dispatch(session, cmd)).toBe(session);
    expect(dispatch(session, { ...cmd, action: "core1" })).toBe(session);
    sela.vitality--;
    expect(dispatch(session, { ...cmd, target: sela.position })).toBe(session);
    ally.vitality--;
    const preview = transition(battle, cmd, difficulty);
    expect(preview.message).toBe(
      `${ally.name}: +1 vitality (${ally.maximumVitality}/${ally.maximumVitality}).`
    );
    expect(dispatch(session, cmd).battle).toEqual(preview.state);
    ally.vitality--;
    expect(transition(battle, cmd, difficulty).message).toContain("+2 vitality");
  });

  it("lets Treat and Assist clear different conditions at full vitality", () => {
    const { battle, difficulty } = selected("sela");
    const ally = battle.units[3];
    const drone = createUnit("restraint-drone", "nearby", { x: 2, y: 6 });
    battle.units.push(drone);
    ally.restraintSource = drone.id;
    ally.conditions = ["marked", "restrained"];
    const cmd = { type: "act", action: "core1", target: ally.position } as const;
    const treat = transition(battle, cmd, difficulty);
    expect(treat.message).toBe(`${ally.name}: Marked cleared.`);
    expect(treat.state.units[3].conditions).toEqual(["restrained"]);
    expect(treat.state.units[3].restraintSource).toBe(drone.id);
    const assist = transition(battle, { ...cmd, action: "assist" }, difficulty);
    expect(assist.message).toBe(`${ally.name}: Restrained cleared.`);
    expect(assist.state.units[3].conditions).toEqual(["marked"]);
    expect(assist.state.units[3].restraintSource).toBeNull();
  });

  it("identifies the crew helped by Nobody Lost and removes the source of restraint", () => {
    const { battle, difficulty } = selected("sela");
    const ally = battle.units[3];
    const drone = createUnit("restraint-drone", "nearby", { x: 2, y: 6 });
    battle.units.push(drone);
    ally.restraintSource = drone.id;
    ally.conditions = ["marked", "restrained"];
    battle.units[2].skills = ["sela-field-care", "sela-stabilize", "sela-nobody-lost"];
    const preview = transition(
      battle,
      { type: "act", action: "skill3", target: ally.position },
      difficulty
    );
    expect(preview.message).toContain(ally.name);
    expect(preview.message).toContain("marked, restrained");
    expect(preview.state.units[3].restraintSource).toBeNull();
    expect(preview.state.units[3].conditions).toEqual([]);
  });
});

describe("negotiating a surrender", () => {
  it("explains both the vitality threshold and which ally breaks isolation", () => {
    const { battle, difficulty } = selected("sela");
    const officer = createUnit("retrieval-officer", "officer", { x: 2, y: 5 });
    const drone = createUnit("restraint-drone", "escort", { x: 2, y: 3 });
    const sela = battle.units[2];
    battle.units = [sela, officer, drone];
    officer.vitality = 3;
    const cmd = { type: "act", action: "core2", target: officer.position } as const;
    const blocked = transition(battle, cmd, difficulty);
    expect(blocked.legal).toBe(false);
    expect(blocked.message).toContain("1–2 vitality");
    expect(blocked.message).toContain("Restraint drone (2,3)");
    sela.skills = ["sela-terms-spoken"];
    expect(transition(battle, cmd, difficulty).message).not.toContain("Reduce");
    drone.vitality = 0;
    expect(transition(battle, cmd, difficulty).state.units[1].surrendered).toBe(true);
  });

  it("lists exactly the people affected by Stand Down", () => {
    const { battle, difficulty } = selected("nera");
    const nera = battle.units[3];
    nera.skills = ["nera-countermand", "nera-return-order", "nera-stand-down"];
    const officer = createUnit("retrieval-officer", "officer", { x: 2, y: 6 });
    const second = createUnit("retrieval-officer", "other", { x: 1, y: 3 });
    const drone = createUnit("restraint-drone", "escort", { x: 2, y: 3 });
    officer.vitality = 2;
    second.vitality = 3;
    battle.units = [nera, officer, second, drone];
    const preview = transition(
      battle,
      { type: "act", action: "skill3", target: nera.position },
      difficulty
    );
    expect(preview.message).toBe("Retrieval officer (2,6) surrenders.");
    expect(preview.state.units.filter((unit) => unit.surrendered).map((unit) => unit.id)).toEqual([
      "officer",
    ]);
  });
});

describe("Nera's service kit", () => {
  it("redirects a legal pending attack without converting a lock order to a strike", () => {
    const { battle, difficulty } = selected("nera");
    const nera = battle.units[3];
    const officer = createUnit("retrieval-officer", "one", { x: 2, y: 6 });
    const engineer = createUnit("lock-engineer", "two", { x: 2, y: 7 });
    battle.units = [nera, createUnit("mara", "mara", { x: 3, y: 6 }), officer, engineer];
    nera.position = { x: 1, y: 7 };
    declareIntents(battle);
    const redirect = (target: typeof nera.position) =>
      transition(battle, { type: "act", action: "core1", target }, difficulty);
    expect(battle.intents[0].targetId).toBe("mara");
    expect(redirect(officer.position).state.intents[0].targetId).toBe("nera");
    expect(redirect(engineer.position).legal).toBe(false);
    officer.ready = false;
    expect(redirect(officer.position).legal).toBe(false);
  });

  it("uses codes on the lock relays and leaves everything else to Interact", () => {
    const { battle, difficulty } = dispatch(
      deploy({ ...newSession(), mission: 6, roster: ["mara", "iven", "sela", "nera"] }),
      { type: "select", unitId: "nera" }
    ) as ReturnType<typeof selected>;
    const [far] = battle.units.filter((unit) => unit.side === "enemy");
    far.position = { x: 1, y: 7 };
    battle.units = [...battle.units.filter((unit) => unit.side === "crew"), far];
    const actor = battle.units[3];
    function service(id: string) {
      const task = battle.objectives.find((item) => item.id === id)!;
      actor.position = task.position;
      return transition(
        battle,
        { type: "act", action: "core2", target: actor.position },
        difficulty
      );
    }
    expect(service("relay-a").state.objectives[0].progress).toBe(2);
    expect(service("vale").legal).toBe(false);
  });
});

describe("late skill choices", () => {
  it("makes all tiers available before the last three fights", () => {
    for (const [mission, count] of [
      [1, 0],
      [2, 1],
      [3, 1],
      [4, 0],
      [5, 2],
      [6, 3],
      [7, 3],
      [8, 3],
    ]) {
      const completed = Array.from({ length: mission }, (_, i) => i);
      const session = deploy({ ...newSession(), mission, completed });
      expect(session.battle!.units[0].skills).toHaveLength(count);
    }
  });

  it("lets Sela heal an already braced worker without taking away displacement protection", () => {
    const { battle, difficulty } = selected("sela");
    const tarn = battle.units[3];
    tarn.vitality -= 2;
    tarn.conditions = ["marked", "braced"];
    battle.units[2].skills = ["sela-field-care", "sela-stabilize", "sela-nobody-lost"];
    const next = transition(
      battle,
      { type: "act", action: "skill3", target: tarn.position },
      difficulty
    );
    expect(next.state.units[3].conditions).toEqual(["braced"]);
    expect(next.state.units[3].vitality).toBe(tarn.vitality + 1);
  });

  it("limits Open Corridor to pending actions and keeps spent enemies free next round", () => {
    const { battle, difficulty } = selected("sela");
    const sela = battle.units[2];
    sela.skills = ["sela-field-care", "sela-stabilize", "sela-open-corridor"];
    const officer = createUnit("retrieval-officer", "spent", { x: 2, y: 5 });
    officer.ready = false;
    battle.units = [sela, officer];
    const cmd = { type: "act", action: "skill3", target: sela.position } as const;
    expect(transition(battle, cmd, difficulty).legal).toBe(false);
    battle.units.push(createUnit("restraint-drone", "next", { x: 2, y: 6 }));
    declareIntents(battle);
    const preview = transition(battle, cmd, difficulty);
    expect(preview.state.units[1].conditions).not.toContain("jammed");
    expect(preview.state.units[2].conditions).toContain("jammed");
  });

  it("allows Tarn to spend a full turn stopping a visible rig three tiles away", () => {
    const { battle, difficulty } = selected("tarn");
    const tarn = battle.units[3];
    tarn.skills = ["tarn-shear-pin", "tarn-bypass", "tarn-clean-stop"];
    const rig = createUnit("linebreaker-rig", "rig", { x: 4, y: 6 });
    battle.units = [tarn, rig];
    const result = transition(
      battle,
      { type: "act", action: "skill3", target: rig.position },
      difficulty
    );
    expect(result.state.units[1].vitality).toBe(0);
    expect(result.state.ap).toBe(0);
  });
});
