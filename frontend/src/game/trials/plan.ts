// Deterministic test players. They read visible positions, published plans and legal actions.
// All three share one evaluator, so a difference in results comes from priorities alone.
import { transition } from "../actions";
import { alive, coverFor, distance, key, movement, neighbors, open } from "../board";
import { dispatch } from "../campaign";
import { intentBlock } from "../intents";
import { complete, contesting, findTask, prerequisite, vulnerable } from "../objectives";
import { corridors } from "../planning";
import type { Battle, Command, Intent, Objective, Point, Session, Unit } from "../types";

export type Player = "clear" | "rush" | "mixed";
type Act = Extract<Command, { type: "act" }>;

interface Weights {
  work: number;
  harm: number;
  blocker: number;
  safety: number;
  approach: number;
  hunt: number;
}

const weights: Record<Player, Weights> = {
  clear: { work: 0, harm: 3, blocker: 0, safety: 1.5, approach: 0, hunt: 0.6 },
  rush: { work: 14, harm: 0.2, blocker: 8, safety: 0.2, approach: 1.4, hunt: 0 },
  mixed: { work: 9, harm: 2.6, blocker: 4, safety: 1.6, approach: 0.8, hunt: 0.25 },
};

const enemiesOf = (battle: Battle) => battle.units.filter((u) => u.side === "enemy" && alive(u));
const crewOf = (battle: Battle) => battle.units.filter((u) => u.side === "crew" && alive(u));

function goals(battle: Battle, optional: boolean) {
  const available = battle.objectives.filter(
    (task) => !complete(task) && !task.failed && !prerequisite(battle, task)
  );
  const detour = available.filter((task) => task.optional);
  return optional && detour.length ? detour : available.filter((task) => !task.optional);
}

export function reach(battle: Battle, unit: Unit): Point[] {
  const found = new Map([[key(unit.position), unit.position]]);
  let edge = [unit.position];
  for (let step = 0; step < movement(unit); step++) {
    edge = edge
      .flatMap((point) => neighbors(point))
      .filter((near) => !found.has(key(near)) && open(battle, near, unit.id));
    for (const near of edge) found.set(key(near), near);
  }
  return [...found.values()].slice(1);
}

function danger(battle: Battle) {
  return battle.intents.reduce((total, intent) => {
    const enemy = battle.units.find((unit) => unit.id === intent.unitId);
    if (!enemy?.ready || !alive(enemy) || intentBlock(battle, intent)) return total;
    return total + threat(battle, enemy, intent);
  }, 0);
}

function threat(battle: Battle, enemy: Unit, { action, targetId }: Intent) {
  if (action === "sabotage") return 4;
  if (action === "lock") return 1 + battle.pressure / 2;
  if (action !== "strike") return 0;
  const target = battle.units.find((unit) => unit.id === targetId)!;
  const loss = Math.max(0, enemy.power - target.armor - target.guard - coverFor(battle, target));
  return loss >= target.vitality ? 8 : loss;
}

function taskValue(battle: Battle, task: Objective, w: Weights) {
  const share = task.kind === "defeat" ? 0 : task.progress * w.work;
  const block = contesting(battle, task).length * w.blocker;
  const hits = vulnerable(battle, task) ? task.integrity * 4 : 0;
  return share + hits - (complete(task) ? 0 : block);
}

function positionValue(battle: Battle, actor: Unit, tasks: Objective[], w: Weights) {
  const hold = tasks.find((task) => task.kind === "hold");
  const holding = hold && distance(actor.position, hold.position) <= 1 ? w.work * 0.6 : 0;
  const staffed = crewOf(battle).some(
    (unit) => unit.id !== actor.id && hold && distance(unit.position, hold.position) <= 1
  );
  const wanted = tasks.filter((task) => !(task === hold && staffed));
  const places = wanted.flatMap((task) =>
    task.kind === "defeat"
      ? battle.units.filter((u) => u.goal === task.id && alive(u)).map((u) => u.position)
      : [task.position]
  );
  const approach = places.length ? (corridors(battle, places).get(key(actor.position)) ?? 30) : 0;
  const foes = enemiesOf(battle).map((unit) => unit.position);
  const hunt = foes.length ? (corridors(battle, foes).get(key(actor.position)) ?? 30) : 0;
  return (
    (staffed ? 0 : holding) -
    Math.max(0, approach - 1) * w.approach -
    Math.max(0, hunt - actor.range) * w.hunt +
    coverFor(battle, actor) * w.safety * 0.5
  );
}

function value(battle: Battle, actorId: string, player: Player, optional: boolean) {
  const w = weights[player];
  if (battle.outcome === "won") return 1000;
  if (battle.outcome === "lost") return -1000;
  const actor = battle.units.find((unit) => unit.id === actorId)!;
  const tasks = goals(battle, optional);
  const foes = enemiesOf(battle).reduce(
    (sum, unit) => sum + 2 + unit.vitality * 0.8 + (findTask(battle, unit.goal) ? 0.5 : 0),
    0
  );
  const health = crewOf(battle).reduce((sum, unit) => sum + 4 + unit.vitality, 0);
  const work = battle.objectives
    .filter((task) => !task.optional || optional)
    .reduce((sum, task) => sum + taskValue(battle, task, w), 0);
  return (
    work +
    positionValue(battle, actor, tasks, w) +
    health * w.safety -
    foes * w.harm -
    danger(battle) * w.safety
  );
}

function deeds(battle: Battle, actor: Unit, player: Player): Act[] {
  const act = (action: Act["action"], target: Point): Act => ({ type: "act", action, target });
  const busy = player === "clear" && enemiesOf(battle).length > 0;
  const work = busy
    ? []
    : battle.objectives.filter((task) => distance(task.position, actor.position) <= 1);
  const shots = actor.used.includes("turn-strike") ? [] : enemiesOf(battle);
  return [
    ...work.map((task) => act("interact", task.position)),
    ...shots
      .filter((unit) => distance(unit.position, actor.position) <= actor.range)
      .map((unit) => act("strike", unit.position)),
    ...(actor.template === "tarn"
      ? shots
          .filter((unit) => distance(unit.position, actor.position) <= 1)
          .map((unit) => act("core2", unit.position))
      : []),
    ...(actor.guard ? [] : [act("guard", actor.position)]),
  ];
}

function options(battle: Battle, player: Player): Act[] {
  const actor = battle.units.find((unit) => unit.id === battle.activeId);
  if (!actor || battle.ap <= 0 || battle.outcome !== "playing") return [];
  const moves = reach(battle, actor).map((target): Act => ({
    type: "act",
    action: "move",
    target,
  }));
  return [...deeds(battle, actor, player), ...moves];
}

/** Look at every pair of actions and keep the first step of the best one. */
function choose(session: Session, asked: Player, optional: boolean): Act | null {
  const battle = session.battle!;
  // With the board empty, clearing first means getting on with the work.
  const player = asked === "clear" && !enemiesOf(battle).length ? "mixed" : asked;
  const actorId = battle.activeId!;
  const score = (state: Battle) => value(state, actorId, player, optional);
  const tryAll = (from: Battle, commands: Act[]) =>
    commands
      .map((command) => ({ command, result: transition(from, command, session.difficulty) }))
      .filter(({ result }) => result.legal)
      .map(({ command, result }) => ({ command, state: result.state }));
  function followUps(state: Battle, { action }: Act) {
    const actor = state.units.find((unit) => unit.id === actorId)!;
    if (state.ap <= 0) return [];
    return action === "move" ? deeds(state, actor, player) : options(state, player);
  }
  let best = { score: score(battle), command: null as Act | null };
  for (const { command, state } of tryAll(battle, options(battle, player))) {
    const ends = [state, ...tryAll(state, followUps(state, command)).map((next) => next.state)];
    const top = Math.max(...ends.map(score));
    if (top > best.score + 1e-6) best = { score: top, command };
  }
  return best.command;
}

function nextWorker(battle: Battle) {
  const ready = crewOf(battle).filter((unit) => unit.ready);
  const pending = battle.intents.find(
    (intent) =>
      intent.action === "strike" &&
      !intentBlock(battle, intent) &&
      battle.units.some((unit) => unit.id === intent.unitId && unit.ready)
  );
  return ready.find((unit) => unit.id === pending?.targetId) ?? ready[0];
}

export interface Trial {
  player: Player;
  /** Take the optional objective first. */
  optional: boolean;
}
const mixed: Trial = { player: "mixed", optional: false };

export function activation(session: Session, { player, optional } = mixed) {
  let current = dispatch(session, { type: "select", unitId: nextWorker(session.battle!).id });
  for (let i = 0; i < 2 && current.battle!.outcome === "playing"; i++) {
    const command = choose(current, player, optional);
    if (!command) break;
    current = dispatch(current, command);
  }
  return current.battle!.outcome === "playing" ? dispatch(current, { type: "end" }) : current;
}

export interface Report {
  outcome: Battle["outcome"];
  round: number;
  vitality: number;
  fallen: number;
  /** Rounds that began with work left and nobody hostile standing or announced. */
  dead: number;
  /** Opponents standing or arriving when the mission ended. */
  opposition: number;
  battle: Battle;
}

export function playMission(session: Session, trial = mixed): Report {
  let dead = 0;
  let before = session.battle!;
  for (let i = 0; i < 100 && session.battle!.outcome === "playing"; i++) {
    before = session.battle!;
    session = activation(session, trial);
    const { battle } = session;
    const started = battle!.called.length > 0;
    if (started && battle!.round > before.round && battle!.outcome === "playing")
      dead += Number(!enemiesOf(battle!).length && !battle!.incoming.length);
  }
  const battle = session.battle!;
  return {
    outcome: battle.outcome,
    round: battle.round,
    vitality: crewOf(battle).reduce((sum, unit) => sum + unit.vitality, 0),
    fallen: 4 - crewOf(battle).length,
    dead,
    opposition: enemiesOf(before).length + before.incoming.length,
    battle,
  };
}
