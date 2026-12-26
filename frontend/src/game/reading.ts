import type { Page, Screen } from "@yarnomancy/campaign";
import { levelIds } from "../content/levels";
import { story } from "../content/story";
import type { Session } from "./types";

export interface ReadingStep {
  id: string;
  screen: Screen;
  screenIndex: number;
}

function screens(session: Session): Screen[] {
  const { stage, mission, story: route } = session;
  if (stage === "battle") return [];
  if (stage === "ending") return story.ending(route);
  if (stage === "opening") {
    const [title, ...following] = story.opening(route);
    return title?.pages.length > 1
      ? [{ ...title, pages: title.pages.slice(1) }, ...following]
      : following;
  }
  const level = levelIds[stage === "interlude" ? mission - 1 : mission];
  return level ? story.stage(level, stage, route) : [];
}

function isPreparation(page: Page) {
  return (
    page.layout === "Mission" &&
    !page.audio &&
    !Object.keys(page.fields).length &&
    page.parts.every((part) => ["briefing", "instruction"].includes(part.kind))
  );
}

function beforeDeployment(screens: Screen[]): Screen[] {
  for (let i = screens.length - 1; i >= 0; i -= 1) {
    const screen = screens[i];
    const pages = [...screen.pages];
    while (pages.length && isPreparation(pages[pages.length - 1])) pages.pop();
    if (pages.length) return [...screens.slice(0, i), { ...screen, pages }];
  }
  return [];
}

export function readingSteps(session: Session): ReadingStep[] {
  const ordered = screens(session);
  const visible = session.stage === "briefing" ? beforeDeployment(ordered) : ordered;
  return visible.map((screen, screenIndex) => ({ id: screen.id, screen, screenIndex }));
}

function savedIndex(steps: ReadingStep[], saved: string | null): number {
  if (!saved) return -1;
  const exact = steps.findIndex((step) => step.id === saved);
  if (exact >= 0) return exact;
  // Earlier readers saved the placement and first passage of a generated page.
  const [, placement, passage] = saved.split("/");
  if (!placement) return -1;
  const samePlacement = (page: Page) => page.id === placement;
  const match = steps.findIndex(({ screen }) =>
    screen.pages.some(
      (page) => samePlacement(page) && page.parts.some((part) => part.id === passage)
    )
  );
  return match >= 0 ? match : steps.findIndex(({ screen }) => screen.pages.some(samePlacement));
}

export function reading(session: Session) {
  if (session.stage === "briefing" && !session.reading) return;
  const steps = readingSteps(session);
  const saved = savedIndex(steps, session.reading);
  const index = saved < 0 ? steps.findIndex((step) => step.screenIndex === session.page) : saved;
  const step = steps[index];
  return step ? { step, index, steps } : undefined;
}
