import { scatter } from "../game/incidental";
import { migrate } from "./migrate";
import { level, story } from "../content/story";
import { reading } from "../game/reading";
import { isEpisodePaused } from "../game/release";
import { characters } from "../content/characters";
import { enemies } from "../content/enemies";
import { encounters, mapTiles } from "../content/encounters";
import { sameSize } from "../game/board";
import { skillChoices } from "../content/skills";
import { resumeRules } from "./oldRules";
import { isRadio, restoreRadio } from "../game/radio";
import type { TaskDefinition } from "../content/types";
import type { Point, Session } from "../game/types";

type Check = (value: unknown) => boolean;
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const text: Check = (value) => typeof value === "string" && value.length < 4000;
const bool: Check = (value) => typeof value === "boolean";
const number =
  (min: number, max: number): Check =>
  (value) =>
    typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
const oneOf =
  (values: readonly unknown[]): Check =>
  (value) =>
    values.includes(value);
const array =
  (check: Check, max = 100): Check =>
  (value) =>
    Array.isArray(value) && value.length <= max && value.every(check);
const nullable =
  (check: Check): Check =>
  (value) =>
    value === null || check(value);
const shape =
  (schema: Record<string, Check>): Check =>
  (value) =>
    record(value) && Object.entries(schema).every(([key, check]) => check(value[key]));
const point = shape({ x: number(0, 15), y: number(0, 9) });
const heroIds = characters.map((character) => character.id);
const templateIds = [...heroIds, ...enemies.map((enemy) => enemy.id)];
const skillIds = skillChoices.map((skill) => skill.id);

const assignments = ["hunt", "contest", "guard", "flee"];
const kinds = ["breach", "defeat", "hold", "protect", "escort", "visit"];

const unit = shape({
  id: text,
  template: oneOf(templateIds),
  name: text,
  side: oneOf(["crew", "enemy"]),
  kind: oneOf(["human", "drone", "rig"]),
  position: point,
  vitality: number(0, 100),
  maximumVitality: number(1, 100),
  armor: number(0, 20),
  power: number(0, 20),
  range: number(1, 20),
  movement: number(1, 20),
  guard: number(0, 1),
  conditions: array(oneOf(["marked", "restrained", "braced", "jammed", "exposed"]), 5),
  ready: bool,
  restraintSource: nullable(text),
  surrendered: bool,
  moved: bool,
  used: array(text),
  skills: array(oneOf(skillIds), 3),
  assignment: oneOf(assignments),
  goal: nullable(text),
  exit: nullable(point),
  leading: bool,
});
const intent = shape({
  unitId: text,
  destination: point,
  targetId: nullable(text),
  action: oneOf(["strike", "guard", "lock", "sabotage"]),
  path: array(point, 20),
  aim: nullable(point),
});
const arrival = shape({
  id: text,
  round: number(1, 100000),
  post: shape({
    role: oneOf(templateIds),
    position: point,
    assignment: oneOf(assignments),
    goal: nullable(text),
    cast: nullable(text),
    exit: nullable(point),
    unless: nullable(text),
  }),
});
const objective = shape({
  kind: oneOf(kinds),
  integrity: number(0, 10),
  failed: bool,
  id: text,
  name: text,
  position: point,
  needed: number(1, 20),
  progress: number(0, 20),
  optional: bool,
  flag: nullable(text),
});
const tiles: Check = (value) =>
  Array.isArray(value) &&
  value.length <= 10 &&
  value.every((row) => typeof row === "string" && /^[#.c+]{1,16}$/.test(row));
const battle = shape({
  mission: number(0, 9),
  round: number(1, 100000),
  tiles,
  units: array(unit, 500),
  objectives: array(objective, 20),
  activeId: nullable(text),
  ap: number(0, 2),
  intents: array(intent, 20),
  shifted: bool,
  incoming: array(arrival, 20),
  ground: number(0, 100),
  called: array(text, 20),
  pressure: number(0, 20),
  outcome: oneOf(["playing", "won", "lost"]),
  storyEvents: (value) => value === undefined || number(0, Number.MAX_SAFE_INTEGER)(value),
  log: array((value) => text(value) || shape({ radio: array(text) })(value), 60),
});
const difficulty = shape({
  name: oneOf(["Story", "Standard", "Exacting", "Custom"]),
  rewinds: number(-1, 20),
  waveDelay: number(0, 3),
  waveExtra: number(0, 2),
  eliteVitality: number(0, 2),
  pressureLimit: number(4, 20),
  preview: number(1, 2),
});
const skills: Check = (value) =>
  record(value) &&
  Object.entries(value).every(
    ([id, choices]) =>
      heroIds.includes(id as (typeof heroIds)[number]) && array(oneOf(skillIds), 3)(choices)
  );
const allowedFacts = new Set([
  ...story.data.inputs,
  ...story.data.outcomes.map((x) => x.sets),
  ...story.data.screens.flatMap((s) =>
    s.pages.flatMap((p) => p.parts.flatMap((b) => (b.sets ? [b.sets] : [])))
  ),
]);
const findIds = story.data.discoveries.map((p) => p.id);
const sessionShape = shape({
  version: oneOf([2]),
  page: number(0, 10000),
  reading: nullable(text),
  seed: number(0, 4294967295),
  chatter: (v) => record(v) && Object.values(v).every(oneOf(story.data.banter.map((p) => p.id))),
  found: array(oneOf(findIds)),
  placements: (v) => record(v) && Object.values(v).every(oneOf(findIds)),
  stage: oneOf(["opening", "introduction", "briefing", "battle", "debrief", "interlude", "ending"]),
  mission: number(0, 9),
  completed: array(number(0, 9), 10),
  roster: array(oneOf(heroIds), 4),
  skills,
  story: array(oneOf([...allowedFacts])),
  difficulty,
  battle: nullable(battle),
  checkpoint: nullable(battle),
  rewindsUsed: number(0, 100000),
});

function validProgress(session: Session): boolean {
  if (session.stage === "interlude" && (session.mission === 0 || session.checkpoint)) return false;
  const count = session.stage === "ending" ? 10 : session.mission;
  return (
    session.completed.length === count &&
    session.completed.every((mission, index) => mission === index)
  );
}

function onRoute(position: Point, task: TaskDefinition) {
  return [task.position, ...task.track].some((p) => p.x === position.x && p.y === position.y);
}

function onBoard({ tiles, units, intents, incoming }: NonNullable<Session["battle"]>) {
  const points = [
    ...units.flatMap((entry) => [entry.position, entry.exit]),
    ...intents.flatMap((entry) => [entry.destination, entry.aim, ...entry.path]),
    ...incoming.flatMap(({ post }) => [post.position, post.exit]),
  ];
  return points.every((p) => !p || tiles[p.y]?.[p.x] !== undefined);
}

function validBattle(value: NonNullable<Session["battle"]>, session: Session): boolean {
  const ids = new Set(value.units.map((entry) => entry.id));
  const expected = encounters[session.mission].tasks;
  const objectivesMatch =
    value.objectives.length === expected.length &&
    value.objectives.every(
      (entry, index) =>
        entry.id === expected[index].id &&
        entry.progress <= entry.needed &&
        onRoute(entry.position, expected[index])
    );
  return (
    value.mission === session.mission &&
    ids.size === value.units.length &&
    objectivesMatch &&
    sameSize(value.tiles, mapTiles(session.mission)) &&
    onBoard(value) &&
    validActive(value) &&
    validUnits(value, session) &&
    value.units.filter((entry) => entry.side === "crew").length === 4 &&
    value.intents.every(
      (entry) =>
        ids.has(entry.unitId) &&
        (entry.targetId === null ||
          ids.has(entry.targetId) ||
          expected.some((task) => task.id === entry.targetId))
    )
  );
}

function validUnits(value: NonNullable<Session["battle"]>, session: Session): boolean {
  const occupied = value.units
    .filter((entry) => entry.vitality > 0 && !entry.surrendered)
    .map((entry) => `${entry.position.x},${entry.position.y}`);
  const positionsValid = new Set(occupied).size === occupied.length;
  return (
    positionsValid &&
    value.units.every((entry) => {
      const hero = characters.some((character) => character.id === entry.template);
      if ((entry.side === "crew") !== hero || entry.vitality > entry.maximumVitality) return false;
      if (hero && (entry.id !== entry.template || !session.roster.includes(entry.id))) return false;
      return (
        entry.vitality === 0 ||
        entry.surrendered ||
        value.tiles[entry.position.y][entry.position.x] !== "#"
      );
    })
  );
}

function validActive(value: NonNullable<Session["battle"]>): boolean {
  const active = value.units.find((entry) => entry.id === value.activeId);
  return (
    value.activeId === null ||
    Boolean(active?.ready && active.side === "crew" && active.vitality > 0)
  );
}

function validRoster(session: Session): boolean {
  return (
    new Set(session.roster).size === session.roster.length &&
    (session.stage === "briefing" || session.roster.length === 4) &&
    (session.mission >= 6 || !session.roster.includes("nera"))
  );
}

function validSelections(session: Session): boolean {
  return Object.entries(session.skills).every(([id, choices]) =>
    choices.every((choice, index) =>
      skillChoices.some(
        (skill) => skill.id === choice && skill.characterId === id && skill.tier === index + 1
      )
    )
  );
}

export function parseSession(input: string): Session {
  const raw: unknown = JSON.parse(input);
  const migrated = record(raw) ? migrate(raw) : raw;
  const value = record(migrated) ? resumeRules(migrated) : migrated;
  if (record(value) && value.version !== 2)
    throw new Error(
      "This save uses an unsupported version. Your existing save has not been replaced."
    );
  if (!sessionShape(value))
    throw new Error(
      "This save is incomplete or damaged. Import a valid backup or start a new campaign."
    );
  const session = value as Session;
  return validateSession(session);
}
function validateSession(session: Session) {
  const statesMatch = ["battle", "debrief"].includes(session.stage) === (session.battle !== null);
  const snapshots = [session.battle, session.checkpoint].filter((entry) => entry !== null);
  if (
    !statesMatch ||
    !validProgress(session) ||
    !validSelections(session) ||
    !validRoster(session) ||
    !snapshots.every((entry) => validBattle(entry, session))
  )
    throw new Error(
      "This save has inconsistent campaign data. Your existing save has not been replaced."
    );
  // Version-one snapshots include old display labels. Keep the work done and
  // restore the current objective names in both the active and rewind states.
  for (const snapshot of snapshots) {
    snapshot.route = session.story;
    restoreRadio(snapshot);
    if (snapshot.storyEvents === undefined)
      snapshot.storyEvents = snapshot.log.filter(isRadio).length;
    snapshot.objectives.forEach((task, index) => {
      const source = level(session.mission, session.story).objective(task.id);
      task.name = source.text!;
      task.flag = source.sets ?? null;
      task.optional = encounters[session.mission].tasks[index].optional;
    });
  }
  return restoreReading(session);
}

function restoreReading(session: Session) {
  if (session.stage === "battle") return scatter({ ...session, reading: null });
  const position = reading(session)?.step;
  if (position && session.reading)
    return { ...session, page: position.screenIndex, reading: position.id };
  if (position || isEpisodePaused(session)) return session;
  if (session.stage === "briefing") return { ...session, reading: null };
  throw Error("This story page is unavailable.");
}
