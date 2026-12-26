import type { Screen } from "@yarnomancy/campaign";
import { level, story } from "../content/story";
import { isEpisodePaused } from "./release";
import type { Session } from "./types";

export function screens(s: Session) {
  if (s.stage === "opening") return story.opening(s.story).slice(1);
  if (s.stage === "ending") return story.ending(s.story);
  if (s.stage === "interlude") return level(s.mission - 1, s.story).interlude;
  if (s.stage === "introduction") return level(s.mission, s.story).introduction;
  if (s.stage === "debrief") return level(s.mission, s.story).debrief;
  return [];
}
export function current(s: Session) {
  return screens(s)[s.page];
}
export function choices(s: Session) {
  const options =
    current(s)?.pages.flatMap((p) => p.parts.filter((b) => b.kind === "option")) ?? [];
  return options.some((p) => p.sets && s.story.includes(p.sets)) ? [] : options;
}
function enter(s: Session, stage: Session["stage"]): Session {
  const next = { ...s, stage, page: 0 };
  if (stage === "briefing" || stage === "ending" || current(next)) return next;
  return finish(next);
}
export function start(s: Session) {
  return enter(s, "opening");
}
function finish(s: Session): Session {
  if (s.stage === "interlude" || s.stage === "opening") return enter(s, "introduction");
  if (s.stage === "introduction") return enter(s, "briefing");
  if (s.stage !== "debrief") return s;
  const completed = [...s.completed, s.mission];
  const next = { ...s, completed, battle: null, checkpoint: null, rewindsUsed: 0 };
  if (s.mission === 9) return enter(next, "ending");
  return enter({ ...next, mission: s.mission + 1 }, "interlude");
}

function revealsPassages(before: Screen, after?: Screen) {
  const visible = new Set(before.pages.flatMap((p) => p.parts.map((b) => b.id)));
  return after?.pages.some((p) => p.parts.some((b) => !visible.has(b.id)));
}

export function advance(s: Session, term = ""): Session {
  if (isEpisodePaused(s.mission)) return s;
  const screen = current(s);
  if (!screen) return s;
  const options = choices(s);
  if (term ? !options.some((x) => x.sets === term) : options.length > 0) return s;
  const next = term ? { ...s, story: story.choose(s.story, screen, term) } : s;
  const pages = screens(next);
  const index = pages.findIndex((x) => x.id === screen.id);
  if (revealsPassages(screen, pages[index])) return { ...next, page: index };
  const page = index < 0 ? s.page : index + 1;
  if (pages[page]) return { ...next, page };
  return finish(next);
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
