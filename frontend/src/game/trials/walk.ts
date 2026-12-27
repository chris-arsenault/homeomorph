// Solvers for the two street puzzles. They move people through the real rules, one command at a
// time, so a solution found here is a solution a player can enter.
import { encounters, taskOf } from "../../content/encounters";
import { distance, key, neighbors, pathTo, same, tileAt, unitAt } from "../board";
import { dispatch } from "../campaign";
import { complete } from "../objectives";
import { syncStreets } from "../streets";
import type { Battle, Command, Point, Session, Unit } from "../types";
import { transition } from "../actions";
import { reach } from "./plan";

type Act = Extract<Command, { type: "act" }>;
const act = (action: "move" | "interact", target: Point): Act => ({ type: "act", action, target });

const streetsAt = (battle: Battle) => encounters[battle.mission].streets!;
const inPlace = (battle: Battle, unit: Unit) =>
  streetsAt(battle).meeting.some((point) => same(point, unit.position));
const done = (battle: Battle, id: string) =>
  battle.objectives.some((task) => task.id === id && complete(task));

/* One Crossing: how soon can one worker finish one stop and reach the deck? */

function alone(battle: Battle, unit: Unit): Battle {
  return { ...battle, units: battle.units.filter((other) => other.id === unit.id) };
}

function steps(session: Session, battle: Battle, id: string): Battle[] {
  const [unit] = battle.units;
  const stop = taskOf(battle.mission, id).position;
  const visit =
    !done(battle, id) && distance(stop, unit.position) <= 1 ? [act("interact", stop)] : [];
  return [...visit, ...reach(battle, unit).map((target) => act("move", target))]
    .map((command) => transition(battle, command, session.difficulty))
    .filter((result) => result.legal)
    .map((result) => result.state);
}

function distinct(battles: Battle[], id: string) {
  const found = new Map<string, Battle>();
  for (const battle of battles) {
    const label = `${key(battle.units[0].position)} ${done(battle, id)}`;
    if (!found.has(label)) found.set(label, battle);
  }
  return [...found.values()];
}

/** Everything one worker can reach by spending both actions. */
function turn(session: Session, battles: Battle[], id: string) {
  const more = (from: Battle[]) =>
    distinct([...from, ...from.flatMap((b) => (b.ap ? steps(session, b, id) : []))], id);
  return more(more(battles));
}

function atRound(battle: Battle, round: number): Battle {
  const state = structuredClone(battle);
  Object.assign(state, { round, ap: 2, activeId: state.units[0].id });
  Object.assign(state.units[0], { ready: true, used: [] });
  syncStreets(state);
  return state;
}

/** The earliest round one worker could finish a stop and reach the deck with nobody in the way. */
export function arrival(session: Session, unit: Unit, id: string): number {
  const battle = session.battle!;
  let states = [atRound(alone(battle, unit), 1)];
  const last = encounters[battle.mission].deadline + 2;
  for (let round = 1; round <= last; round++) {
    states = turn(session, states, id);
    if (states.some((state) => done(state, id) && inPlace(state, state.units[0]))) return round;
    states = states.map((state) => atRound(state, round + 1));
  }
  return last + 1;
}

function orders<T>(items: T[]): T[][] {
  if (items.length < 2) return [items];
  return items.flatMap((item, i) =>
    orders(items.filter((_, n) => n !== i)).map((rest) => [item, ...rest])
  );
}

/** The last arrival for every way to share out the stops. */
export function assignments(session: Session) {
  const { units, objectives } = session.battle!;
  const ids = objectives.map((task) => task.id);
  const times = units.map((unit) => ids.map((id) => arrival(session, unit, id)));
  return orders(ids).map((order) => Math.max(...order.map((id, i) => times[i][ids.indexOf(id)])));
}

/**
 * One full solution, found by a separate search over all four workers. Each entry is a worker's
 * place in the crew followed by the commands for that activation.
 */
const crossing: [worker: number, ...commands: (string | number)[]][] = [
  [2, "move", 3, 4, "move", 4, 6],
  [0, "move", 2, 1],
  [1, "move", 1, 5],
  [3, "interact", 1, 7, "move", 3, 6],
  [2, "move", 7, 6, "move", 9, 5],
  [3, "move", 5, 6, "move", 6, 5],
  [0, "move", 4, 2, "move", 7, 2],
  [1, "move", 3, 6, "move", 6, 6],
  [1],
  [0],
  [3, "move", 7, 6],
  [2, "move", 10, 3],
  [0, "interact", 7, 3, "move", 7, 4],
  [1, "interact", 6, 7, "move", 6, 4],
  [3, "move", 6, 7],
  [2, "move", 9, 1],
  [0, "move", 8, 5, "move", 9, 4],
  [2, "move", 10, 1, "interact", 10, 2],
  [1, "move", 7, 5, "move", 9, 5],
  [3, "move", 8, 7, "move", 10, 7],
];

export function crossFerry(session: Session): Session {
  const crew = session.battle!.units.map((unit) => unit.id);
  for (const [worker, ...commands] of crossing) {
    session = dispatch(session, { type: "select", unitId: crew[worker] });
    for (let i = 0; i < commands.length; i += 3) {
      const [action, x, y] = commands.slice(i, i + 3) as ["move" | "interact", number, number];
      const next = dispatch(session, act(action, { x, y }));
      if (next === session) throw new Error(`The recorded crossing fails at ${action} ${x},${y}.`);
      session = next;
    }
    if (session.battle!.outcome === "playing") session = dispatch(session, { type: "end" });
  }
  return session;
}

/* Aftershape: which room can each worker reach while someone else holds the street? */

export interface Door {
  gate: Point;
  sides: string[];
  plates: { room: string; point: Point }[];
}

export function roomOf(battle: Battle, start: Point): string {
  const gates = streetsAt(battle).streets.map((street) => key(street.gate));
  if (gates.includes(key(start))) return "street";
  const seen = new Map([[key(start), start]]);
  for (const [, point] of seen)
    neighbors(point)
      .filter((near) => tileAt(battle, near) !== "#" && !gates.includes(key(near)))
      .forEach((near) => seen.set(key(near), near));
  return [...seen.keys()].sort()[0];
}

export function doors(battle: Battle): Door[] {
  return streetsAt(battle).streets.map((street) => ({
    gate: street.gate,
    sides: [
      ...new Set(
        neighbors(street.gate)
          .filter((point) => tileAt(battle, point) !== "#")
          .map((point) => roomOf(battle, point))
      ),
    ],
    plates:
      street.kind === "plate"
        ? street.plates.map((point) => ({ point, room: roomOf(battle, point) }))
        : [],
  }));
}

export interface Passing {
  mover: number;
  holder: number;
  plate: Point;
  gate: Point;
  to: string;
}

/** Everyone who can change rooms now, and who has to hold the street for them. */
export function passings(rooms: string[], all: Door[]): Passing[] {
  return rooms.flatMap((from, mover) =>
    all
      .filter((door) => door.sides.includes(from))
      .flatMap(({ gate, sides, plates }) =>
        plates.flatMap(({ room, point }) => {
          const holder = rooms.findIndex((other, n) => n !== mover && other === room);
          const to = sides.find((side) => side !== from)!;
          return holder < 0 ? [] : [{ mover, holder, plate: point, gate, to }];
        })
      )
  );
}

export const after = (rooms: string[], { mover, to }: Passing) =>
  rooms.map((room, i) => (i === mover ? to : room));

/** The shortest list of passings that brings everyone to the desk by way of every stop. */
export function depotPlan(battle: Battle): Passing[] {
  const all = doors(battle);
  const stops = battle.objectives.map((task) => roomOf(battle, task.position));
  const goal = roomOf(battle, streetsAt(battle).meeting[0]);
  const first = battle.units.map((unit) => roomOf(battle, unit.position));
  const queue = [{ rooms: first, seen: new Set(first), plan: [] as Passing[] }];
  const known = new Set<string>();
  for (const { rooms, seen, plan } of queue) {
    if (rooms.every((room) => room === goal) && stops.every((stop) => seen.has(stop))) return plan;
    for (const passing of passings(rooms, all)) {
      const next = after(rooms, passing);
      const visited = new Set([...seen, passing.to]);
      const label = `${next.join("|")} ${[...visited].sort().join("|")}`;
      if (known.has(label)) continue;
      known.add(label);
      queue.push({ rooms: next, seen: visited, plan: [...plan, passing] });
    }
  }
  throw new Error("The depot has no solution.");
}

type Job = { unitId: string; targets: Point[]; visit: boolean };

function step(session: Session, { targets, visit }: Job): Session {
  const battle = session.battle!;
  const unit = battle.units.find((entry) => entry.id === battle.activeId)!;
  if (visit && distance(unit.position, targets[0]) <= 1)
    return dispatch(session, act("interact", targets[0]));
  const path = targets.map((target) => pathTo(battle, unit, target, 100)).find(Boolean) ?? [];
  const near = reach(battle, unit).map(key);
  const next = [...path].reverse().find((point) => near.includes(key(point)));
  return next ? dispatch(session, act("move", next)) : session;
}

/** Give everyone one activation. People without a job stay where they are. */
function playRound(session: Session, jobs: Job[]): Session {
  const waiting = session.battle!.units.map((unit) => unit.id);
  const busy = jobs.map((job) => job.unitId);
  const order = [...busy, ...waiting.filter((id) => !busy.includes(id))];
  for (const unitId of new Set(order)) {
    if (session.battle!.outcome !== "playing") return session;
    session = dispatch(session, { type: "select", unitId });
    const job = jobs.find((entry) => entry.unitId === unitId);
    if (job) session = step(step(session, job), job);
    if (session.battle!.outcome === "playing") session = dispatch(session, { type: "end" });
  }
  return session;
}

function visits(battle: Battle): Job[] {
  return battle.objectives
    .filter((task) => !complete(task))
    .flatMap((task) => {
      const room = roomOf(battle, task.position);
      const unit = battle.units.find((entry) => roomOf(battle, entry.position) === room);
      return unit ? [{ unitId: unit.id, targets: [task.position], visit: true }] : [];
    });
}

/** Free tiles in a room, those farthest from its streets first. */
function parking(battle: Battle, room: string): Point[] {
  const spots = battle.tiles
    .flatMap((row, y) => [...row].map((_, x) => ({ x, y })))
    .filter((point) => tileAt(battle, point) !== "#" && !unitAt(battle, point))
    .filter((point) => roomOf(battle, point) === room);
  const gates = streetsAt(battle).streets.map((street) => street.gate);
  const clearance = (point: Point) => Math.min(...gates.map((gate) => distance(gate, point)));
  return spots.sort((a, b) => clearance(b) - clearance(a));
}

function pass(session: Session, { mover, holder, plate, to }: Passing): Session {
  const id = (index: number) => session.battle!.units[index].id;
  for (let i = 0; i < 12 && session.battle!.outcome === "playing"; i++) {
    const battle = session.battle!;
    const { position } = battle.units[mover];
    if (roomOf(battle, position) === to) break;
    // Two people can block a narrow room. If the way stays shut, everyone else moves back.
    const makeWay = battle.units
      .filter((_, n) => i > 2 && n !== mover && n !== holder)
      .map((unit) => ({
        unitId: unit.id,
        targets: parking(battle, roomOf(battle, unit.position)),
        visit: false,
      }));
    session = playRound(session, [
      { unitId: id(holder), targets: [plate], visit: false },
      ...makeWay,
      { unitId: id(mover), targets: parking(battle, to), visit: false },
    ]);
  }
  return session;
}

export function walkDepot(session: Session): Session {
  const settle = (current: Session) => {
    for (let i = 0; i < 6 && visits(current.battle!).length; i++)
      current = playRound(current, visits(current.battle!));
    return current;
  };
  return depotPlan(session.battle!).reduce(
    (current, passing) => settle(pass(current, passing)),
    settle(session)
  );
}
