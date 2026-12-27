import type { Data, Passage } from "@yarnomancy/campaign";
import { campaignAct, levelIds } from "./levels";
import { encounters } from "./encounters";
import { sites } from "./sites";
import { characters } from "./characters";

const arrivals = (index: number) => encounters[index].waves.flatMap((wave) => wave.trigger ?? []);

function checkBoard(parts: Passage[], index: number) {
  for (const task of encounters[index].tasks) {
    const found = parts.filter((p) => p.game?.key === task.id);
    if (found.length !== 1 || found[0].kind !== (task.optional ? "optional" : "objective"))
      throw Error("Invalid objective " + levelIds[index] + "/" + task.id);
  }
  checkUnbound(parts, index);
  checkEvents(parts, index);
}
function checkUnbound(parts: Passage[], index: number) {
  const { tasks } = encounters[index];
  for (const p of parts.filter((p) => ["objective", "optional"].includes(p.kind))) {
    if (!tasks.some((t) => t.id === p.game?.key) || p.guard)
      throw Error("Unbound or conditional objective " + p.id);
  }
  const silent = arrivals(index).find((name) => !parts.some((p) => p.game?.trigger === name));
  if (silent) throw Error("Missing arrival event " + silent);
}
function validStep(hook: string, needed: number) {
  const [, n, rest] = hook.split(".");
  return rest === undefined && Number.isInteger(Number(n)) && Number(n) > 0 && Number(n) <= needed;
}
function checkEvents(parts: Passage[], index: number) {
  const { tasks } = encounters[index];
  const known = ["enter", "success", "failure", "surrender", ...arrivals(index)];
  for (const p of parts) {
    const hook = p.game?.trigger;
    if (!hook || known.includes(hook)) continue;
    const [key, n] = hook.split(".");
    const task = tasks.find((t) => t.id === key);
    if (!task || (n && !validStep(hook, task.needed))) throw Error("Unknown event " + hook);
  }
}
export function validateBindings(data: Data) {
  if (data.levels.map((x) => x.id).join() !== levelIds.join())
    throw Error("Campaign and encounter order differ");
  data.levels.forEach(({ parents }) => campaignAct(parents));
  checkEndpoints(data);
  checkSites(data);
  checkBanter(data);
  checkCast(data);
  for (const id of ["repair=yes", "guard=yes", "passage=yes", "watch=yes"]) {
    if (!data.consumes.includes(id) || !data.outcomes.some((o) => o.sets === id))
      throw Error("Missing tactical effect " + id);
  }
  if (!data.inputs.includes("enemy=spared")) throw Error("Missing surrender event");
  levelIds.forEach((id, i) => {
    const screens = data.screens.filter((s) => s.level === id);
    if (!screens.some((s) => s.stage === "briefing")) throw Error("No briefing for " + id);
    checkBoard(
      screens.filter((s) => s.stage === "gameplay").flatMap((s) => s.pages.flatMap((p) => p.parts)),
      i
    );
  });
}

function checkCast(data: Data) {
  for (const p of characters) if (!data.cast[p.id]) throw Error("Missing crew member " + p.id);
  for (const { cast } of encounters.flatMap((e) => [
    ...e.enemies,
    ...e.waves.flatMap((wave) => wave.units),
  ])) {
    if (cast && !data.cast[cast]) throw Error("Missing encounter character " + cast);
  }
}

function checkSites(data: Data) {
  for (const p of data.discoveries) {
    if (
      p.game.site &&
      !data.levels.some(
        (l, i) =>
          (!p.parent || l.parents.includes(p.parent)) &&
          sites(i).some((site) => site.id === p.game.site)
      )
    )
      throw Error("Unknown discovery site " + p.game.site);
  }
}

function checkEndpoints(data: Data) {
  const title = data.screens.find((x) => x.stage === "opening")?.pages[0];
  if (
    !title?.parts.some((b) => b.kind === "heading") ||
    !data.screens.some((x) => x.stage === "ending")
  )
    throw Error("Missing campaign title or ending");
}

function checkBanter(data: Data) {
  for (const page of data.banter) {
    const speakers = new Set(page.parts.flatMap((p) => (p.speaker ? [p.speaker] : [])));
    if (
      speakers.size === 0 ||
      speakers.size > 4 ||
      [...speakers].some((s) => !characters.some((c) => c.id === s))
    )
      throw Error("No possible deployment for " + page.id);
    const after = data.levels.findIndex((l) => l.id === page.game.after);
    if (
      !data.levels.some(
        (l, i) =>
          i > after &&
          i !== 4 &&
          i !== 9 &&
          (!page.parent || l.parents.includes(page.parent)) &&
          (!speakers.has("nera") || i >= 6)
      )
    )
      throw Error("No playable level for " + page.id);
  }
}
