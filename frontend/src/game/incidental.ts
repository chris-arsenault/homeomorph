import { draw, matches } from "@yarnomancy/campaign";
import { levelIds, isWalk } from "../content/levels";
import { sites } from "../content/sites";
import { story } from "../content/story";
import { alive, key } from "./board";
import type { Command, Session } from "./types";

function context(s: Session) {
  return {
    level: levelIds[s.mission],
    completed: s.completed.map((i) => levelIds[i]),
    state: s.story,
  };
}
export function scatter(s: Session): Session {
  const available = story.discoveries({ ...context(s), found: s.found });
  const placements = { ...s.placements };
  for (const site of sites(s.mission)) {
    const slot = levelIds[s.mission] + "." + site.id;
    if (placements[slot]) continue;
    const pool = available.filter(
      (p) =>
        (p.game.site || "field") === site.id &&
        !Object.entries(placements).some(
          ([location, id]) => location.startsWith(levelIds[s.mission] + ".") && id === p.id
        )
    );
    const local = pool.filter((p) => p.parent);
    const unlocked = pool.filter((p) => p.guard || p.game.after);
    const priority = [local, unlocked, pool].find((items) => items.length);
    const pick = priority && draw(priority, s.seed, slot);
    if (pick) placements[slot] = pick.id;
  }
  return { ...s, placements };
}

export function markers(s: Session) {
  if (s.stage !== "battle") return [];
  const available = story.discoveries({ ...context(s), found: s.found });
  return sites(s.mission).flatMap((site) => {
    const id = s.placements[levelIds[s.mission] + "." + site.id];
    const page = available.find((p) => p.id === id);
    return page ? [{ page, position: site.position, coordinate: key(site.position) }] : [];
  });
}
export function inspect(s: Session, id: string): Session {
  if (!markers(s).some((m) => m.page.id === id)) return s;
  return { ...s, found: [...s.found, id] };
}

export function quietMove(s: Session, command: Command): Session {
  const b = s.battle;
  if (
    !b ||
    b.outcome !== "playing" ||
    isWalk(s.mission) ||
    command.type !== "act" ||
    command.action !== "move" ||
    s.chatter[s.mission]
  )
    return s;
  const participants = b.units.filter((u) => u.side === "crew" && alive(u)).map((u) => u.template);
  const exchange = story.banter({
    ...context(s),
    participants,
    played: Object.values(s.chatter),
    seed: s.seed,
  });
  return exchange ? { ...s, chatter: { ...s.chatter, [s.mission]: exchange.id } } : s;
}
export function exchange(s: Session) {
  const id = s.chatter[s.mission];
  const talk = story.data.banter.find((p) => p.id === id);
  if (!talk || !s.battle) return;
  const crew = s.battle.units.filter((u) => u.side === "crew").map((u) => u.template);
  if (talk.parts.some((p) => p.speaker && !crew.includes(p.speaker))) return;
  const state = story.resolve(s.story);
  return { ...talk, parts: talk.parts.filter((p) => matches(p.guard, state)) };
}
