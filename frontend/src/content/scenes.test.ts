import { level, account } from "./story";
import { describe, expect, it } from "vitest";
import { encounters } from "./encounters";

function fieldScene(i: number, route: string[]) {
  return level(i, route)
    .debrief.flatMap((s) => s.pages.flatMap((p) => p.parts))
    .filter((p) => p.kind === "line")
    .map((b) => ({ line: b.text! }));
}
function epilogueAccounts(route: string[]) {
  return Object.fromEntries(
    ["mara", "iven", "sela", "tarn", "nera"].map((id) => [id, account(9, id, route)?.line])
  );
}

describe("campaign rhythm", () => {
  it.each([4, 9])("gives every stop a voice and keeps the walk free of combat in %i", (mission) => {
    const encounter = encounters[mission];
    expect(encounter).toMatchObject({ enemies: [], waves: [], shiftRound: 0 });
    expect(encounter.streets!.streets.length).toBeGreaterThan(0);
    const lines = encounter.tasks.map((task) => {
      expect(task).toMatchObject({ needed: 1, optional: false });
      return account(mission, task.id, ["tram=ari", "ring=vale", "tow=garden"])!.line;
    });
    expect(lines.every(Boolean)).toBe(true);
    expect(new Set(lines).size).toBe(lines.length);
  });
  it("returns to the kitchen line without new opponents in the last act", () => {
    const roles = (i: number) =>
      [...encounters[i].enemies, ...encounters[i].waves.flatMap((wave) => wave.units)].map(
        (post) => post.role
      );
    const learned = new Set([1, 2, 3, 5, 6].flatMap(roles));
    expect([7, 8].flatMap(roles).every((role) => learned.has(role))).toBe(true);
    expect(
      encounters.flatMap((e, i) => (e.tasks.some((t) => t.kind === "hold") ? [i] : []))
    ).toEqual([0, 3, 7]);
  });
});

describe("field conversations", () => {
  it("continues the depot story through the playable epilogue", () => {
    const scenes = encounters.map((_, index) =>
      fieldScene(index, ["tram=ari", "ferry=ari", "tow=garden"])
    );
    expect(scenes[0].some((entry) => entry.line.includes("ring for the fruit tram"))).toBe(true);
    expect(scenes[9][0].line).toContain("Twice");
    expect(scenes.every((scene) => scene.length >= 2)).toBe(true);
  });
  it("remembers how the ferry crossed when the last tram needs help", () => {
    const statement = (flags: string[]) => fieldScene(7, flags)[0].line;
    expect(statement(["ferry=ari"])).toContain("boats");
    expect(statement(["ferry=lanterns"])).toContain("lanterns");
    expect(statement(["ferry=dark"])).toContain("smuggled");
  });
  it("distinguishes Renn standing down, relief and forced shutdown", () => {
    const report = (flags: string[]) =>
      fieldScene(8, flags)
        .map((entry) => entry.line)
        .join(" ");
    expect(report(["winch=saved", "train=beacon", "enemy=spared"])).toContain("stand down");
    expect(report(["train=beacon", "tram=nera"])).toContain("relieved you");
    expect(report(["enemy=spared"])).toContain("relieved you");
    expect(report(["wreck=rammed", "train=beacon"])).toContain("Cut the feed");
  });
  it("carries the rescue and the cost of the last tow into the new morning", () => {
    const account = epilogueAccounts([
      "ring=dockhands",
      "winch=saved",
      "wreck=rammed",
      "map=lift",
      "tram=nera",
    ]);
    expect(account.tarn).toContain("six new benches");
    expect(account.iven).toContain("I leave");
    expect(account.sela).toContain("new roof");
    expect(account.nera).toContain("captain");
    expect(epilogueAccounts(["tram=mora"]).mara).toContain("tram");
    expect(epilogueAccounts(["enemy=spared"]).nera).toContain("stay");
    expect(epilogueAccounts([]).nera).toContain("civilian ship");
  });
});
