import { it, expect } from "vitest";
import { story } from "../content/story";
import { levelIds } from "../content/levels";
import { parseSession } from "../storage/validate";
import { deploy, dispatch, newSession, restart, rewind } from "./campaign";
import { markers, inspect, exchange } from "./incidental";
import { transition } from "./actions";

function firstMove(seed: number) {
  const start = deploy(newSession(undefined, seed));
  const selected = dispatch(start, { type: "select", unitId: "mara" });
  expect(selected.chatter).toEqual({});
  const command = { type: "act", action: "move", target: { x: 2, y: 2 } } as const;
  const next = dispatch(selected, command);
  expect(next.battle).toEqual(transition(selected.battle!, command, start.difficulty).state);
  return next;
}
it("keeps the draw through reload, rewind and retry, independent of combat", () => {
  const moved = firstMove(7);
  expect(exchange(moved)).toBeDefined();
  const [fixed, random] = markers(moved);
  expect(fixed.page.game.site).toBe("notice");
  const found = inspect(moved, random.page.id);
  expect(found.battle).toBe(moved.battle);
  expect(inspect(found, random.page.id)).toBe(found);
  const restored = parseSession(JSON.stringify(found));
  expect(restored).toEqual(found);
  const retry = deploy(restart(rewind(restored)));
  expect(retry.chatter).toEqual(moved.chatter);
  expect(retry.placements).toEqual(moved.placements);
  expect(markers(retry)).toEqual([fixed]);
  expect(story.journal([], [], retry.found)).toContainEqual(random.page);
});
it("varies both draws across campaigns", () => {
  const runs = Array.from({ length: 12 }, (_, i) => firstMove(i));
  expect(new Set(runs.map((s) => s.chatter[0])).size).toBeGreaterThan(1);
  expect(new Set(runs.map((s) => markers(s)[1].page.id)).size).toBeGreaterThan(1);
});
it("only offers eligible crew, conditions, levels and milestones", () => {
  const base = { level: levelIds[0], completed: [], state: [], found: [] };
  const speaker = { ...base, participants: ["iven", "nera"], seed: 1, played: [] };
  expect(story.banter(speaker)).toBeUndefined();
  const late = { ...speaker, level: levelIds[6], completed: levelIds.slice(0, 6) };
  const talk = story.banter(late)!;
  expect(talk.parts.some((p) => p.speaker === "nera")).toBe(true);
  expect(story.banter({ ...late, played: [talk.id] })).toBeUndefined();
  expect(story.discoveries(base).some((p) => p.guard || p.game.after)).toBe(false);
  const options = story.discoveries({
    ...base,
    level: levelIds[7],
    completed: levelIds.slice(0, 7),
    state: ["medic=saved"],
  });
  expect(options.some((p) => p.game.after)).toBe(true);
  expect(options.some((p) => p.guard === "medic=saved")).toBe(true);
  expect(options.some((p) => p.game.site === "notice")).toBe(false);
  const crossing = deploy({ ...newSession(), mission: 4, completed: [0, 1, 2, 3] });
  expect(markers(crossing)[0].page.game.title).toContain("ferry ticket");
});
