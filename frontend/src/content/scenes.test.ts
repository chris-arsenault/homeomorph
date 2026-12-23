import { describe, expect, it } from "vitest";
import { encounters } from "./encounters";
import { fieldScene } from "./scenes";
import { account, epilogueAccounts } from "./testimony";

describe("campaign rhythm", () => {
  it.each([4, 9])("gives every stop a voice and leaves the walk untimed in %i", (mission) => {
    const encounter = encounters[mission];
    expect(encounter).toMatchObject({
      enemies: [],
      reinforcement: null,
      shiftRound: 0,
      deadline: 0,
    });
    const lines = encounter.tasks.map((task) => {
      expect(task).toMatchObject({ needed: 1, optional: false });
      return account(mission, task.id, [])!.line;
    });
    expect(lines.every(Boolean)).toBe(true);
    expect(new Set(lines).size).toBe(lines.length);
  });
  it("returns to the kitchen line without new opponents in the last act", () => {
    const roles = (i: number) => encounters[i].enemies.map((enemy) => enemy.id);
    const learned = new Set([1, 2, 3, 5, 6].flatMap(roles));
    expect([7, 8].flatMap(roles).every((role) => learned.has(role))).toBe(true);
    expect(encounters.flatMap((e, i) => (e.hold ? [i] : []))).toEqual([3, 7]);
  });
});

describe("field conversations", () => {
  it("continues the depot story through the playable epilogue", () => {
    const scenes = encounters.map((_, index) => fieldScene(index, []));
    expect(scenes[0].some((entry) => entry.line.includes("garden bell"))).toBe(true);
    expect(scenes[9][0].line).toContain("Twice");
    expect(scenes.every((scene) => scene.length >= 2 && scene.length <= 4)).toBe(true);
  });
  it("keeps passenger statements distinct from publishing names", () => {
    const statement = (flags: string[]) => fieldScene(7, flags)[0].line;
    expect(statement(["ari-trusted"])).toContain("statements");
    expect(statement(["public-passengers"])).toContain("names");
    expect(statement(["private-passengers"])).toContain("my own crossing");
  });
  it("distinguishes Renn standing down, relief and forced shutdown", () => {
    const report = (flags: string[]) =>
      fieldScene(8, flags)
        .map((entry) => entry.line)
        .join(" ");
    expect(report(["shared-repair", "local-truth", "mercy"])).toContain("stand down");
    expect(report(["local-truth", "nera-speaks"])).toContain("relieved you");
    expect(report(["mercy"])).toContain("relieved you");
    expect(report(["open-passage", "local-truth"])).toContain("Cut the feed");
  });
  it("carries trust, privacy and repair arrangements into different futures", () => {
    const account = epilogueAccounts([
      "independent-repair",
      "shared-repair",
      "open-passage",
      "private-records",
      "nera-speaks",
    ]);
    expect(account.tarn).toContain("Six workshops");
    expect(account.iven).toContain("I leave");
    expect(account.sela).toContain("two receipts");
    expect(account.nera).toContain("hearing");
    expect(epilogueAccounts(["mora-speaks"]).mara).toContain("minutes");
    expect(epilogueAccounts(["mercy"]).nera).toContain("stay");
    expect(epilogueAccounts([]).nera).toContain("struck me");
  });
});
