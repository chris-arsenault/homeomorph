import { expect, it, vi } from "vitest";
import { story } from "../content/story";
import { parseSession } from "../storage/validate";
import { debrief, deploy, newSession } from "./campaign";
import { advance, choices, readPrevious, start } from "./progression";
import { reading, readingSteps } from "./reading";

vi.mock("../../campaign-release", () => ({ episodeEnd: "aftershape" }));

function expectedScreens(
  level: string,
  stage: "introduction" | "briefing" | "debrief" | "interlude",
  route: string[]
) {
  return story
    .stage(level, stage, route)
    .map((screen) => ({
      id: screen.id,
      pages:
        stage === "briefing"
          ? screen.pages.filter((page) => page.layout !== "Mission")
          : screen.pages,
    }))
    .filter((screen) => screen.pages.length);
}

it("keeps every level's authored screens and their visible pages together in order", () => {
  const route = ["wall=opened", "wreck=towed", "train=beacon", "morning=stay"];
  for (const [mission, level] of story.data.levels.entries()) {
    for (const stage of ["introduction", "briefing", "debrief", "interlude"] as const) {
      const session = {
        ...newSession(),
        stage,
        mission: stage === "interlude" ? mission + 1 : mission,
        story: route,
      };
      const shown = readingSteps(session);
      expect(shown.map(({ screen }) => ({ id: screen.id, pages: screen.pages }))).toEqual(
        expectedScreens(level.id, stage, route)
      );
    }
  }
});

it("resumes authored screens and only deploys after the final briefing screen", () => {
  const first = start(newSession());
  expect(deploy(first)).toBe(first);
  const next = advance(first);
  const loaded = parseSession(JSON.stringify(next));
  expect(reading(loaded)?.step.id).toBe("the-upper-landing");
  expect(reading(readPrevious(loaded))?.step.id).toBe("the-welcome-stair");
  const last = advance(loaded);
  expect(reading(last)?.step.id).toBe("breakfast-on-the-sway");
  expect(deploy(advance(last)).stage).toBe("battle");

  const legacy = { ...newSession(), reading: undefined };
  expect(deploy(parseSession(JSON.stringify(legacy))).stage).toBe("battle");
});

it("recovers a legacy placement cursor even if its passage moved to a new screen", () => {
  const first = start(newSession());
  const upper = reading(advance(first))!.step;
  const [page] = upper.screen.pages;
  const old = { ...first, reading: `before-the-turn-briefing/${page.id}/${page.parts[0].id}` };
  expect(parseSession(JSON.stringify(old)).reading).toBe(upper.id);
});

it("opens the authored consequence screen after committing a choice", () => {
  const receiving = story.data.screens.find((screen) => screen.id === "the-barrier")!;
  const at = story.data.screens.findIndex((screen) => screen.id === "leaving-the-depot") + 1;
  const followup = {
    ...receiving,
    id: "another-decision",
    level: "before-the-turn",
    pages: receiving.pages.filter((page) => page.layout === "Choice"),
  };
  story.data.screens.splice(at, 0, followup);
  try {
    const won = deploy(newSession());
    won.battle!.outcome = "won";
    const report = debrief(won);
    const atFirst = { ...report, reading: "the-bell-behind-the-wall" };
    expect(advance(atFirst, "wreck=towed")).toBe(atFirst);
    const answer = advance(atFirst, "wall=opened");
    expect(reading(answer)?.step.id).toBe("leaving-the-depot");
    expect(
      reading(answer)
        ?.step.screen.pages.flatMap((page) => page.parts)
        .some((part) => part.guard === "wall=opened")
    ).toBe(true);
    expect(choices(answer)).toEqual([]);
    const atSecond = advance(answer);
    expect(reading(atSecond)?.step.id).toBe(followup.id);
    expect(advance(atSecond, "wreck=towed").story).toEqual(["wall=opened", "wreck=towed"]);
  } finally {
    story.data.screens.splice(at, 1);
  }
});
