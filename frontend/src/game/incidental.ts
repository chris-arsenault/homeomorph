import { draw } from "@yarnomancy/campaign";
import { levelIds, isWalk } from "../content/levels";
import { sites } from "../content/sites";
import { boardBanterLines, chooseBoardBanter, story } from "../content/story";
import { alive, key } from "./board";
import type { Battle, Session } from "./types";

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
  if (!s.battle || !markers(s).some((m) => m.page.id === id)) return s;
  return {
    ...s,
    battle: { ...s.battle, storyEvents: s.battle.storyEvents + 1 },
    found: [...s.found, id],
  };
}

export function finishQuietActivation(before: Battle, after: Session): Session {
  const battle = after.battle;
  const moved = before.units.some((unit) => unit.id === before.activeId && unit.moved);
  if (
    !battle ||
    battle.outcome !== "playing" ||
    !moved ||
    isWalk(after.mission) ||
    after.chatter[after.mission] ||
    after.checkpoint?.storyEvents !== battle.storyEvents
  )
    return after;
  const participants = battle.units
    .filter((u) => u.side === "crew" && alive(u))
    .map((u) => u.template);
  const exchange = chooseBoardBanter({
    ...context(after),
    participants,
    played: Object.values(after.chatter),
    seed: after.seed,
  });
  return exchange
    ? { ...after, chatter: { ...after.chatter, [after.mission]: exchange.id } }
    : after;
}
export function exchange(s: Session, id: string) {
  const talk = story.data.banter.find((page) => page.id === id);
  return talk ? boardBanterLines(talk, story.resolve(s.story)) : [];
}
