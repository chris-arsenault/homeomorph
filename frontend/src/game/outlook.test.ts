import { describe, expect, it } from "vitest";
import { optionalDeadline } from "./objectives";
import { transition } from "./actions";
import { deploy, difficulties, dispatch, newSession } from "./campaign";
import { declareIntents } from "./intents";
import { endOutlook, freeOrder } from "./outlook";
import { checkOutcome } from "./turns";
import { createUnit } from "./units";

const standard = difficulties[1];
function finalDefense() {
  const session = dispatch(deploy({ ...newSession(), mission: 7 }), {
    type: "select",
    unitId: "mara",
  });
  const battle = session.battle!;
  battle.round = 4;
  battle.shifted = true;
  for (const task of battle.objectives) if (!task.optional) task.progress = task.needed;
  battle.objectives[2].progress--;
  battle.units[0].position = battle.objectives[2].position;
  battle.units = [
    battle.units[0],
    createUnit("retrieval-officer", "one", { x: 8, y: 7 }),
    createUnit("retrieval-officer", "two", { x: 10, y: 7 }),
  ];
  declareIntents(battle);
  return battle;
}

describe("activation forecast", () => {
  it("accounts for both attacks and the second attack's mark bonus before awarding the defense", () => {
    const battle = finalDefense();
    checkOutcome(battle, standard);
    expect(battle.outcome).toBe("playing");
    const before = structuredClone(battle);
    const forecast = endOutlook(battle, standard);
    expect(battle).toEqual(before);
    const actual = transition(battle, { type: "end" }, standard).state;
    expect(actual.units[0].vitality).toBe(3);
    expect(actual.round).toBe(4);
    expect(actual.outcome).toBe("won");
    expect(forecast.outcome).toBe(actual.outcome);
    expect(forecast.changes).toEqual([
      "Mara Ell · 8 → 3 HP, marked",
      "Ferries across · 3/3 rounds",
      "Defense complete",
    ]);
  });

  it("warns when the last strike of the defense will bring down the last crew member", () => {
    const battle = finalDefense();
    battle.units[0].vitality = 5;
    const forecast = endOutlook(battle, standard);
    expect(forecast.changes[0]).toContain("incapacitated");
    expect(forecast.outcome).toBe("lost");
    expect(transition(battle, { type: "end" }, standard).state.outcome).toBe("lost");
  });

  it("warns of a full lock before another crew member can act", () => {
    const battle = finalDefense();
    battle.units[1] = createUnit("lock-engineer", "engineer", { x: 8, y: 7 });
    battle.units.push(createUnit("iven", "iven", { x: 2, y: 1 }));
    battle.pressure = 7;
    declareIntents(battle);
    const forecast = endOutlook(battle, standard);
    expect(forecast.changes[0]).toContain("8/8");
    expect(forecast.outcome).toBe("lost");
  });

  it("reports a free movement only when Iven can actually take it", () => {
    const battle = dispatch(deploy(newSession()), { type: "select", unitId: "iven" }).battle!;
    const actor = battle.units[1];
    actor.skills = ["iven-angle-found", "iven-slip-route", "iven-already-gone"];
    battle.ap = 0;
    expect(freeOrder(battle, standard)).toBeNull();
    actor.used.push("turn-strike");
    expect(freeOrder(battle, standard)).toBe("skill3");
    actor.used.push("turn-gone");
    expect(freeOrder(battle, standard)).toBeNull();
  });

  it("caps optional time at the last playable round on Story", () => {
    const battle = deploy({ ...newSession(), mission: 1 }).battle!;
    expect(optionalDeadline(battle, difficulties[0])).toBe(7);
  });
});
