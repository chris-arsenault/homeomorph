import { transition } from "../actions";
import { alive, distance, pathTo, same } from "../board";
import { dispatch } from "../campaign";
import type { Battle, Session } from "../types";

function battleOf(session: Session): Battle {
  return session.battle!;
}

// These helpers play real commands, without teleporting or weakening enemy statistics.
export function simpleActivation(session: Session, detour = false): Session {
  const battle = battleOf(session);
  const hero = battle.units.find((unit) => unit.side === "crew" && unit.ready && alive(unit));
  if (!hero) throw new Error("No ready hero");
  let current = dispatch(session, { type: "select", unitId: hero.id });
  for (let ap = 0; ap < 2; ap += 1) current = chooseAction(current, detour);
  if (battleOf(current).outcome === "playing") current = dispatch(current, { type: "end" });
  return current;
}

function movementGoals(tasks: Battle["objectives"], mission: number) {
  const optional = tasks.filter((task) => task.optional);
  if (optional.length) return optional;
  return mission === 5 ? tasks.slice(0, 1) : tasks;
}

function chooseAction(session: Session, detour: boolean): Session {
  const battle = battleOf(session);
  const hero = battle.units.find((unit) => unit.id === battle.activeId)!;
  if (battle.outcome !== "playing") return session;
  const tasks = battle.objectives.filter(
    (task) => (detour || !task.optional) && task.progress < task.needed
  );
  for (const task of tasks) {
    const command = { type: "act", action: "interact", target: task.position } as const;
    if (transition(battle, command, session.difficulty).legal) return dispatch(session, command);
  }
  const targets = battle.units
    .filter((unit) => unit.side === "enemy" && alive(unit))
    .sort((a, b) => a.vitality - b.vitality);
  for (const target of targets) {
    const command = { type: "act", action: "strike", target: target.position } as const;
    if (transition(battle, command, session.difficulty).legal) return dispatch(session, command);
  }
  const goals = movementGoals(tasks, battle.mission);
  const tiles = battle.tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y })));
  const candidates = tiles.filter(
    (point) => !same(point, hero.position) && pathTo(battle, hero, point, hero.movement)
  );
  candidates.sort(
    (a, b) =>
      Math.min(...goals.map((goal) => distance(a, goal.position))) -
      Math.min(...goals.map((goal) => distance(b, goal.position)))
  );
  if (candidates[0] && goals.length)
    return dispatch(session, { type: "act", action: "move", target: candidates[0] });
  return dispatch(session, { type: "act", action: "guard", target: hero.position });
}
