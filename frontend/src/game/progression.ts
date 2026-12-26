import { story } from "../content/story";
import { isEpisodePaused } from "./release";
import { reading, readingSteps, type ReadingStep } from "./reading";
import type { Session } from "./types";

export function choices(s: Session, step = reading(s)?.step) {
  const groups = step?.screen.pages.map((page) =>
    page.parts.filter((part) => part.kind === "option")
  );
  return (
    groups?.find(
      (group) => group.length && !group.some((part) => part.sets && s.story.includes(part.sets))
    ) ?? []
  );
}

function at(s: Session, step: ReadingStep) {
  return { ...s, page: step.screenIndex, reading: step.id };
}

function enter(s: Session, stage: Session["stage"]): Session {
  const next = { ...s, stage, page: 0, reading: null };
  const first = readingSteps(next)[0];
  if (first) return at(next, first);
  if (stage === "briefing" || stage === "ending" || isEpisodePaused(next.mission)) return next;
  return finish(next);
}
export function start(s: Session) {
  return enter(s, "opening");
}
function finish(s: Session): Session {
  if (s.stage === "interlude" || s.stage === "opening") return enter(s, "introduction");
  if (s.stage === "introduction") return enter(s, "briefing");
  if (s.stage === "briefing") return { ...s, page: 0, reading: null };
  if (s.stage !== "debrief") return s;
  const completed = [...s.completed, s.mission];
  const next = { ...s, completed, battle: null, checkpoint: null, rewindsUsed: 0 };
  if (s.mission === 9) return enter(next, "ending");
  return enter({ ...next, mission: s.mission + 1 }, "interlude");
}

function revealsPassages(before: ReadingStep, after?: ReadingStep) {
  const visible = new Set(before.screen.pages.flatMap((page) => page.parts.map((part) => part.id)));
  return after?.screen.pages.some((page) => page.parts.some((part) => !visible.has(part.id)));
}

export function advance(s: Session, term = ""): Session {
  if (isEpisodePaused(s.mission)) return s;
  const book = reading(s);
  if (!book) return s;
  const { step, index, steps } = book;
  const options = choices(s, step);
  if (term ? !options.some((x) => x.sets === term) : options.length > 0) return s;
  if (term) return choose(s, step, index, term);
  return nextReading(s, steps[index + 1]);
}

function nextReading(s: Session, step?: ReadingStep) {
  return step ? at(s, step) : finish(s);
}

function choose(s: Session, step: ReadingStep, index: number, term: string) {
  const next = { ...s, story: story.choose(s.story, step.screen, term) };
  const steps = readingSteps(next);
  const same = steps.findIndex((entry) => entry.id === step.id);
  if (same < 0) return nextReading(next, steps[index]);
  if (revealsPassages(step, steps[same]) || choices(next, steps[same]).length)
    return at(next, steps[same]);
  return nextReading(next, steps[same + 1]);
}

export function readPrevious(s: Session): Session {
  if (isEpisodePaused(s.mission)) return s;
  const book = reading(s);
  const previous = book?.steps[book.index - 1];
  return previous ? at(s, previous) : s;
}
export function continueStory(s: Session) {
  return s.stage === "interlude" ? advance(s) : s;
}
export function debrief(session: Session): Session {
  if (session.stage !== "battle" || session.battle?.outcome !== "won") return session;
  let route = session.story;
  for (const task of session.battle.objectives) {
    if (task.optional && task.progress >= task.needed && task.flag)
      route = story.record(route, task.flag);
  }
  if (session.battle.units.some((u) => u.side === "enemy" && u.surrendered))
    route = story.record(route, "enemy=spared");
  return enter({ ...session, story: route, checkpoint: null }, "debrief");
}
