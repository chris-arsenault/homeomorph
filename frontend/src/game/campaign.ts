import { eventCall } from "./radio";
import { finishQuietActivation, scatter } from "./incidental";
import { characters } from "../content/characters";
import { deploymentPoints, encounters, mapTiles } from "../content/encounters";
import { skillChoices } from "../content/skills";
import { account, level, story } from "../content/story";
import { isWalk } from "../content/levels";
import { transition } from "./actions";
import { declareIntents } from "./intents";
import type { Battle, Command, Difficulty, Session } from "./types";
import { createUnit } from "./units";
import { syncStreets } from "./streets";
import { opponent, syncTargets } from "./waves";

export { advance, continueStory, debrief } from "./progression";

export const difficulties: readonly Difficulty[] = [
  {
    name: "Story",
    rewinds: -1,
    waveDelay: 1,
    waveExtra: 0,
    eliteVitality: 0,
    pressureLimit: 10,
    preview: 2,
  },
  {
    name: "Standard",
    rewinds: 3,
    waveDelay: 0,
    waveExtra: 0,
    eliteVitality: 0,
    pressureLimit: 8,
    preview: 1,
  },
  {
    name: "Exacting",
    rewinds: 1,
    waveDelay: 0,
    waveExtra: 1,
    eliteVitality: 1,
    pressureLimit: 6,
    preview: 1,
  },
];

export function newSession(difficulty: Difficulty = difficulties[1], seed = 0): Session {
  return {
    version: 2,
    page: 0,
    reading: null,
    seed,
    chatter: {},
    found: [],
    placements: {},
    stage: "briefing",
    mission: 0,
    completed: [],
    roster: ["mara", "iven", "sela", "tarn"],
    skills: {},
    story: [],
    difficulty: { ...difficulty },
    battle: null,
    checkpoint: null,
    rewindsUsed: 0,
  };
}

export const skillMilestones = [1, 3, 5] as readonly number[];

export function unlockedTiers(session: Session): number {
  return skillMilestones.filter((mission) => session.completed.includes(mission)).length;
}

export function availableRoster(session: Session): string[] {
  return characters
    .filter((character) => character.id !== "nera" || session.mission >= 6)
    .map((character) => character.id);
}

function skillSelection(session: Session, id: string): string[] {
  return Array.from(
    { length: unlockedTiers(session) },
    (_, index) =>
      session.skills[id]?.[index] ??
      skillChoices.find((skill) => skill.characterId === id && skill.tier === index + 1)!.id
  );
}

function finaleAssistance(battle: Battle, flags: string[]): void {
  if (battle.mission !== 8) return;
  if (flags.includes("repair=yes")) {
    battle.objectives
      .filter((task) => task.id.startsWith("anchor"))
      .forEach((task) => {
        task.needed = 1;
      });
    battle.log.push("Vale's team prepares the anchors: each repair now needs 1 interaction.");
  }
  if (flags.includes("passage=yes")) {
    battle.units
      .filter((unit) => unit.side === "enemy" && unit.goal === "passage")
      .forEach((unit) => {
        unit.surrendered = true;
      });
    syncTargets(battle);
    battle.log.push("Civilian crews keep voluntary passage open.");
  }
  if (flags.includes("watch=yes")) {
    battle.log.push(
      "A coordinator refuses the order to join this fight and lowers a line to the orchard."
    );
  }
  if (flags.includes("guard=yes")) {
    battle.units
      .filter((unit) => unit.side === "crew")
      .forEach((unit) => {
        unit.guard = 1;
      });
    battle.log.push("The districts light the ring. Everyone begins with Guard.");
  }
}

function prepareWalk(battle: Battle) {
  const { streets } = encounters[battle.mission];
  if (!streets) return;
  for (const unit of battle.units) unit.movement = streets.pace[0];
  syncStreets(battle);
}

export function deploy(session: Session): Session {
  if (
    session.stage !== "briefing" ||
    session.reading !== null ||
    session.roster.length !== 4 ||
    new Set(session.roster).size !== 4
  )
    return session;
  if (session.roster.some((id) => !availableRoster(session).includes(id))) return session;
  const encounter = encounters[session.mission];
  const narrative = level(session.mission, session.story);
  const battle: Battle = {
    route: session.story,
    mission: session.mission,
    round: 1,
    tiles: mapTiles(session.mission),
    activeId: null,
    ap: 0,
    units: [
      ...session.roster.map((id, index) =>
        createUnit(
          id,
          id,
          deploymentPoints[index],
          isWalk(session.mission) ? [] : skillSelection(session, id)
        )
      ),
      ...encounter.enemies.map((post, index) =>
        opponent(post, `enemy-${index}`, session.difficulty.eliteVitality)
      ),
    ],
    objectives: encounter.tasks.map(({ id, kind, position, needed, optional, integrity }) => ({
      id,
      kind,
      position,
      needed,
      optional,
      integrity,
      name: narrative.objective(id).text!,
      flag: narrative.objective(id).sets ?? null,
      progress: 0,
      failed: false,
    })),
    intents: [],
    shifted: false,
    incoming: [],
    ground: 0,
    called: [],
    pressure: 0,
    outcome: "playing",
    storyEvents: 0,
    log: ["Round 1. Choose a ready crew member."],
  };
  finaleAssistance(battle, story.resolve(session.story));
  prepareWalk(battle);
  declareIntents(battle);
  const arrival = eventCall(battle, "enter");
  if (arrival) {
    battle.log.unshift(arrival);
    battle.storyEvents++;
  }
  return scatter({ ...session, stage: "battle", battle, checkpoint: null, rewindsUsed: 0 });
}

function recordVisit(session: Session, battle: Battle, command: Command) {
  if (isWalk(session.mission) && command.type === "act" && command.action === "interact") {
    const task = battle.objectives.find(
      (entry) => entry.position.x === command.target.x && entry.position.y === command.target.y
    );
    const voice = task && account(session.mission, task.id, session.story);
    if (voice) battle.log[battle.log.length - 1] = voice.line;
  }
}

export function dispatch(session: Session, command: Command): Session {
  if (session.stage !== "battle" || !session.battle) return session;
  const result = transition(session.battle, command, session.difficulty);
  if (!result.legal) return session;
  recordVisit(session, result.state, command);
  const checkpoint =
    command.type === "select" ? structuredClone(session.battle) : session.checkpoint;
  const next = { ...session, battle: result.state, checkpoint };
  return command.type === "end" ? finishQuietActivation(session.battle, next) : next;
}

/** The walks are puzzles, so trying a step again is always free. */
export const rewindLimit = (session: Session) =>
  isWalk(session.mission) ? -1 : session.difficulty.rewinds;

export function rewind(session: Session): Session {
  const limit = rewindLimit(session);
  if (!session.checkpoint || (limit >= 0 && session.rewindsUsed >= limit)) return session;
  return {
    ...session,
    stage: "battle",
    battle: structuredClone(session.checkpoint),
    checkpoint: null,
    rewindsUsed: session.rewindsUsed + 1,
  };
}

export function restart(session: Session): Session {
  return {
    ...session,
    stage: "briefing",
    page: 0,
    reading: null,
    battle: null,
    checkpoint: null,
    rewindsUsed: 0,
  };
}
