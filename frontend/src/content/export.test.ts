import { expect, it } from "vitest";
import { matches } from "@yarnomancy/campaign";
import { story } from "./story";
import { validateBindings } from "./bindings";
import { newSession, advance } from "../game/campaign";
import { parseSession } from "../storage/validate";
import { start } from "../game/progression";
import { reading } from "../game/reading";

it("projects all screens and each passenger decision from the milestone", () => {
  const { screens } = story.data;
  expect(screens.length).toBeGreaterThan(0);
  for (const screen of screens) {
    const resolved = story.stage(screen.level, screen.stage, []).find((s) => s.id === screen.id);
    if (!matches(screen.guard, story.resolve([]))) expect(resolved).toBeUndefined();
    if (resolved) expect(resolved.pages.length).toBeGreaterThan(0);
  }
  for (const person of ["mora", "ari", "nera"]) {
    const page = story.level("terms-of-survival", ["tram=" + person]).interlude[0].pages[0];
    expect(page.parts).toHaveLength(4);
    expect(page.parts[0].balloons![0].speaker).toBe(person);
  }
  expect(story.resolve(["enemy=spared"])).toContain("renn=relieved");
  expect(story.resolve(["enemy=spared", "winch=saved", "train=beacon"])).toContain(
    "renn=stand-down"
  );
  expect(
    story.level("terms-of-survival", []).objective("relay-c").onProgress(2, false)[0].speaker
  ).toBe("eni");
});
it("fails the build for incorrect task keys and unknown map sites", () => {
  const data = structuredClone(story.data);
  data.screens
    .flatMap((s) => s.pages.flatMap((p) => p.parts))
    .find((b) => b.kind === "objective")!.game!.key = "unknown";
  expect(() => validateBindings(data)).toThrow(/objective/);
  const bad = structuredClone(story.data);
  bad.discoveries[0].game.site = "absent";
  expect(() => validateBindings(bad)).toThrow(/site/);
});
it("advances and resumes additional authored screens without a fixed count", () => {
  const screens = story.data.screens;
  const initial = screens[0];
  try {
    screens.splice(1, 0, { ...initial, id: "another" }, { ...initial, id: "third" });
    const first = start(newSession());
    expect(reading(first)?.step.screen.id).toBe("another");
    const next = parseSession(JSON.stringify(advance(first)));
    expect(reading(next)?.step.screen.id).toBe("third");
    expect(advance(next).stage).toBe("briefing");
  } finally {
    screens.splice(1, 2);
  }
});
