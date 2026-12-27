import { loadCampaign, matches, type Route, type Page, type Screen } from "@yarnomancy/campaign";
import file from "./homeomorph.yarn";
import { levelIds } from "./levels";

export const story = loadCampaign(file);
export const names: Record<string, string> = Object.fromEntries(
  Object.entries(story.data.cast).map(([id, p]) => [id, p.name])
);
export const level = (mission: number, state: Route = []) => story.level(levelIds[mission], state);

export interface BanterLine {
  speaker: string;
  text: string;
}

export function boardBanterLines(page: Page, state: Route): BanterLine[] {
  const visible = page.parts.filter((part) => matches(part.guard, state));
  if (visible.length < 1 || visible.length > 2) return [];
  const lines = visible.flatMap((part) =>
    part.kind === "line" && part.speaker && part.text
      ? [{ speaker: part.speaker, text: part.text }]
      : []
  );
  return lines.length === visible.length &&
    new Set(lines.map((line) => line.speaker)).size === lines.length
    ? lines
    : [];
}

export function chooseBoardBanter(context: Parameters<typeof story.banter>[0]) {
  const state = story.resolve(context.state);
  const banter = file.data.banter.filter((page) => boardBanterLines(page, state).length > 0);
  return loadCampaign({ ...file, data: { ...file.data, banter } }).banter(context);
}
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
export function levelComics(mission: number, state: Route, includeInterlude = true) {
  const stages: Screen["stage"][] = ["introduction", "briefing", "debrief"];
  if (includeInterlude) stages.push("interlude");
  return stages
    .flatMap((stage) => story.stage(levelIds[mission], stage, state))
    .flatMap((screen) => screen.pages.filter((page) => page.layout === "Comic"));
}
export function account(mission: number, id: string, state: Route) {
  const parts = level(mission, state).event(id);
  const speaker = parts[0]?.speaker;
  if (speaker) return { speaker, line: parts.map((p) => p.text).join(" ") };
}
export const after = (p: Page) => levelIds.indexOf(p.game.after) + 1;
export function journalPages(through: number, state: Route, found: Route = []) {
  return story.journal(state, levelIds.slice(0, through), found);
}
export interface DossierEntry {
  id: string;
  title: string;
  page: Page;
  notes: Page[];
  after: number;
  latest: number;
  epilogue: string | null;
}
export function dossiers(pages: readonly Page[], through: number, state: Route): DossierEntry[] {
  const people = pages.filter((p) => p.layout === "Dossier");
  const profiles = people.filter((p) => p.game.title);
  return profiles
    .filter((page, index) => profiles.findIndex((p) => p.subject === page.subject) === index)
    .map((page) => {
      const id = page.subject;
      const notes = people.filter((x) => x.subject === id && x.id !== page.id);
      const voice = through === 10 ? account(9, id, state) : undefined;
      const start = after(page);
      const latest = Math.max(start, ...notes.map(after), voice ? 10 : 0);
      return {
        id,
        title: page.game.title,
        page,
        notes,
        after: start,
        latest,
        epilogue: voice?.line ?? null,
      };
    });
}
export function dossierRole(id: string, through: number, state: Route): string {
  const page = journalPages(through, state).find(
    (p) => p.layout === "Dossier" && p.game.title && p.subject === id
  );
  return page?.parts.find((b) => b.kind === "paragraph")?.text ?? "";
}
