import { eventCall } from "./radio";
import { finishQuietActivation, scatter } from "./incidental";
import { characters } from "../content/characters";
import { deploymentPoints, encounters, mapTiles } from "../content/encounters";
import { skillChoices } from "../content/skills";
import { account, level, names, story } from "../content/story";
import { isWalk } from "../content/levels";
import { transition } from "./actions";
import { declareIntents } from "./intents";
import type { Battle, Command, Difficulty, Session } from "./types";
import { createUnit } from "./units";

export { advance, continueStory, debrief } from "./progression";

export const difficulties: readonly Difficulty[] = [
  {
    name: "Story",
    rewinds: -1,
    reinforcementDelay: 1,
    eliteVitality: 0,
    optionalRounds: 3,
    preview: 2,
  },
  {
    name: "Standard",
    rewinds: 3,
    reinforcementDelay: 0,
    eliteVitality: 0,
    optionalRounds: 0,
    preview: 1,
  },
  {
    name: "Exacting",
    rewinds: 1,
    reinforcementDelay: -1,
    eliteVitality: 1,
    optionalRounds: -2,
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
    const passage = battle.objectives.find((task) => task.id === "passage");
    if (passage) passage.progress = passage.needed;
    battle.log.push("Civilian crews keep voluntary passage open.");
  }
  if (flags.includes("watch=yes")) {
    const enemy = battle.units.find((unit) => unit.template === "field-coordinator");
    if (enemy) enemy.surrendered = true;
    battle.log.push("The coordinator turns away from the fight and lowers a line to the orchard.");
  }
  if (flags.includes("guard=yes")) {
    battle.pressure = 0;
    battle.units
      .filter((unit) => unit.side === "crew")
      .forEach((unit) => {
        unit.guard = 1;
      });
    battle.log.push("The districts light the ring. Everyone begins with Guard.");
  }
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
      ...(encounter.enemyArrival ? [] : encounter.enemies).map(({ id, position, cast }, index) => {
        const unit = createUnit(
          id,
          `enemy-${index}`,
          position,
          [],
          session.difficulty.eliteVitality
        );
        if (cast) unit.name = names[cast];
        return unit;
      }),
    ],
    objectives: encounter.tasks.map((task) => ({
      ...task,
      name: narrative.objective(task.id).text!,
      optional: task.optional ?? false,
      flag: narrative.objective(task.id).sets ?? null,
      progress: 0,
    })),
    intents: [],
    shifted: false,
    reinforcementsArrived: false,
    pressure: 0,
    outcome: "playing",
    storyEvents: 0,
    log: ["Round 1. Choose a ready crew member."],
  };
  finaleAssistance(battle, story.resolve(session.story));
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

export function rewind(session: Session): Session {
  const limit = session.difficulty.rewinds;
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
