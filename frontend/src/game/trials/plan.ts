// Deterministic test player. Reads visible positions, published plans and legal actions only.
import { isWalk } from "../../content/testimony";
import { transition } from "../actions";
import { alive, coverFor, distance, key, neighbors, tileAt, movement } from "../board";
import { dispatch } from "../campaign";
import { intentBlock } from "../intents";
import { isHold, prerequisite, qualifiedCrew } from "../objectives";
import type { Action, Battle, Command, Objective, Point, Session, Unit } from "../types";

export type Approach = Partial<Record<"optional" | "fightFirst" | "fixedOrder", boolean>>;

function goals(battle: Battle, approach: Approach) {
  const tasks = battle.objectives.filter((o) => o.progress < o.needed && !prerequisite(battle, o));
  const detour = tasks.filter((o) => o.optional);
  if (approach.optional && detour.length) return detour;
  return tasks.filter(
    (o) => !o.optional && !(isHold(battle, o) && qualifiedCrew(battle, o).length)
  );
}

function nextWorker(battle: Battle, approach: Approach) {
  const crew = battle.units.filter((u) => u.side === "crew" && alive(u) && u.ready);
  if (approach.fixedOrder) return crew[0];
  for (const intent of battle.intents) {
    if (!battle.units.some((u) => u.id === intent.unitId && u.ready) || intentBlock(battle, intent))
      continue;
    if (intent.action !== "strike") continue;
    const target = crew.find((u) => u.id === intent.targetId);
    if (target) return target;
  }
  const tasks = goals(battle, approach);
  return crew.find((u) => tasks.some((o) => distance(o.position, u.position) <= 1)) ?? crew[0];
}

function attempt(session: Session, action: Action, target: Point) {
  const cmd: Command = { type: "act", action, target };
  return transition(session.battle!, cmd, session.difficulty).legal ? cmd : undefined;
}

function advanceTask(session: Session, tasks: Objective[]) {
  const actor = session.battle!.units.find((u) => u.id === session.battle!.activeId)!;
  for (const task of tasks) {
    if (
      actor.template === "nera" &&
      task.needed - task.progress > 1 &&
      distance(actor.position, task.position) <= 1
    ) {
      const codes = attempt(session, "core2", task.position);
      if (codes) return codes;
    }
    const interact = attempt(session, "interact", task.position);
    if (interact) return interact;
  }
}

function attack(session: Session, actor: Unit, urgent: boolean) {
  const battle = session.battle!;
  function priority(unit: Unit) {
    if (unit.template === "lock-engineer") return 0;
    if (
      unit.ready &&
      battle.intents.some(
        (i) => i.unitId === unit.id && i.action === "strike" && !intentBlock(battle, i)
      )
    )
      return 1;
    return 2;
  }
  const targets = battle.units.filter(
    (u) => u.side === "enemy" && alive(u) && (!urgent || priority(u) < 2)
  );
  targets.sort((a, b) => priority(a) - priority(b) || a.vitality - b.vitality);
  for (const unit of targets) {
    if (distance(unit.position, actor.position) > actor.range) continue;
    if (actor.template === "tarn") {
      const tool = attempt(session, "core2", unit.position);
      if (tool) return tool;
    }
    const strike = attempt(session, "strike", unit.position);
    if (strike) return strike;
  }
}

// Distance to a working position, following the actual corridors around solid walls.
function travelCosts(battle: Battle, tasks: Objective[]) {
  const queue: Point[] = [];
  const costs = new Map<string, number>();
  function add(point: Point, cost: number) {
    if (costs.has(key(point)) || tileAt(battle, point) === "#") return;
    costs.set(key(point), cost);
    queue.push(point);
  }
  for (const task of tasks) {
    for (const point of [task.position, ...neighbors(task.position)]) add(point, 0);
  }
  for (const point of queue) {
    for (const near of neighbors(point)) add(near, costs.get(key(point))! + 1);
  }
  return costs;
}

function holdPosition(battle: Battle, actor: Unit) {
  return battle.objectives.some(
    (t) =>
      isHold(battle, t) && t.progress < t.needed && qualifiedCrew(battle, t)[0]?.id === actor.id
  );
}

function step(session: Session, actor: Unit, target: Point, action: Action, cost: number) {
  const battle = session.battle!;
  if (distance(actor.position, target) > 7) return;
  if (action === "move" && distance(actor.position, target) > movement(actor)) return;
  const cmd: Command = { type: "act", action, target };
  const result = transition(battle, cmd, session.difficulty);
  if (!result.legal) return;
  const moved = result.state.units.find((u) => u.id === actor.id)!;
  const cover = coverFor(result.state, moved);
  const threatened = result.state.intents.some(
    (i) => i.targetId === actor.id && i.action === "strike" && !intentBlock(result.state, i)
  );
  return { cmd, cost: cost * 3 - cover + (threatened ? 2 : 0) };
}

function advanceWorker(session: Session, actor: Unit, tasks: Objective[]) {
  const battle = session.battle!;
  if (!tasks.length || holdPosition(battle, actor)) return;
  const costs = travelCosts(battle, tasks);
  const start = costs.get(key(actor.position)) ?? Infinity;
  const moves: Action[] = actor.template === "iven" ? ["core2", "move", "skill2"] : ["move"];
  const choices: { cmd: Command; cost: number }[] = [];
  for (const [xy, cost] of costs) {
    if (cost >= start) continue;
    const [x, y] = xy.split(",").map(Number);
    const target = { x, y };
    for (const action of moves) {
      const option = step(session, actor, target, action, cost);
      if (!option) continue;
      choices.push(option);
      break;
    }
  }
  return choices.sort((a, b) => a.cost - b.cost)[0]?.cmd;
}

function order(session: Session, approach: Approach): Command | undefined {
  const battle = session.battle!;
  const actor = battle.units.find((u) => u.id === battle.activeId)!;
  if (battle.ap <= 0) return;
  const tasks = goals(battle, approach);
  return (
    advanceTask(session, tasks) ??
    attack(session, actor, !approach.fightFirst) ??
    advanceWorker(session, actor, tasks) ??
    attack(session, actor, false) ??
    (!isWalk(battle.mission) && !actor.guard
      ? attempt(session, "guard", actor.position)
      : undefined)
  );
}

export function activation(
  session: Session,
  approach: Approach = {},
  commands: Command[] = []
): Session {
  function send(cmd: Command) {
    const next = dispatch(session, cmd);
    if (session === next) throw new Error(`Rejected ${JSON.stringify(cmd)}`);
    commands.push(cmd);
    session = next;
  }
  send({ type: "select", unitId: nextWorker(session.battle!, approach).id });
  for (let i = 0; i < 3 && session.battle!.outcome === "playing"; i++) {
    const cmd = order(session, approach);
    if (!cmd) break;
    send(cmd);
  }
  if (session.battle!.outcome === "playing") send({ type: "end" });
  return session;
}
