import { loadCampaign, type Route, type Page } from "@yarnomancy/campaign";
import file from "./homeomorph.yarn";
import { levelIds } from "./levels";

export const story = loadCampaign(file);
export const names: Record<string, string> = Object.fromEntries(
  Object.entries(story.data.cast).map(([id, p]) => [id, p.name])
);
export const level = (mission: number, state: Route = []) => story.level(levelIds[mission], state);
export function briefing(mission: number, state: Route = []) {
  const parts = story
    .stage(levelIds[mission], "briefing", state)
    .flatMap((s) => s.pages.filter((p) => p.layout === "Mission").flatMap((p) => p.parts));
  const text = (kind: string) =>
    parts
      .filter((p) => p.kind === kind)
      .map((p) => p.text)
      .join(" ");
  return { instructions: text("instruction"), brief: text("briefing") };
}
export const lessons = levelIds.map((_, i) => briefing(i).instructions);
export function account(mission: number, id: string, state: Route) {
  const parts = level(mission, state).event(id);
  const speaker = parts[0]?.speaker;
  if (speaker) return { speaker, line: parts.map((p) => p.text).join(" ") };
}
export const pageText = (p: Page) =>
  p.parts.filter((x) => x.kind === "paragraph").map((x) => x.text!);
export const after = (p: Page) => levelIds.indexOf(p.game.after) + 1;
export function journalPages(through: number, state: Route) {
  return story.journal(state, levelIds.slice(0, through));
}
export function dossiers(through: number, state: Route) {
  const people = journalPages(through, state).filter((p) => p.layout === "Dossier");
  return people
    .filter((p) => p.game.title)
    .map((p) => {
      const id = p.subject;
      const [role, quote, portrait, duty] = pageText(p);
      const notes = people
        .filter((x) => x.subject === id && x.id !== p.id)
        .map((x) => ({ after: after(x), text: pageText(x).join(" ") }));
      const voice = through === 10 && account(9, id, state);
      if (voice) notes.push({ after: 10, text: voice.line });
      return { id, role, quote, portrait, duty, name: p.game.title, notes, after: after(p) };
    });
}
export function encyclopedia(through: number, state: Route = []) {
  return journalPages(through, state)
    .filter((p) => p.layout === "Lore")
    .map((p) => {
      const [category, overview, detail] = pageText(p);
      return {
        title: p.game.title,
        category,
        overview,
        detail,
        map: p.game.location,
        after: after(p),
      };
    });
}
