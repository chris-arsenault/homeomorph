import type { Encounter } from "../encounters";
import type { Point, Post, TaskDefinition, TaskKind, Wave } from "../types";

type Extra<T> = Partial<Omit<T, "position">>;

export const at = (x: number, y: number): Point => ({ x, y });

export function task(
  id: string,
  kind: TaskKind,
  position: Point,
  needed = 1,
  extra: Extra<TaskDefinition> = {}
): TaskDefinition {
  return {
    id,
    kind,
    position,
    needed,
    optional: false,
    after: [],
    integrity: 0,
    track: [],
    reward: null,
    ...extra,
  };
}

function post(role: string, position: Point, extra: Extra<Post>): Post {
  return {
    role,
    position,
    assignment: "hunt",
    goal: null,
    cast: null,
    exit: null,
    unless: null,
    ...extra,
  };
}

export const hunt = (role: string, position: Point, extra: Extra<Post> = {}) =>
  post(role, position, extra);
export const contest = (role: string, position: Point, goal: string, extra: Extra<Post> = {}) =>
  post(role, position, { assignment: "contest", goal, ...extra });
export const guard = (role: string, position: Point, goal: string, extra: Extra<Post> = {}) =>
  post(role, position, { assignment: "guard", goal, ...extra });
export const flee = (role: string, position: Point, goal: string, exit: Point) =>
  post(role, position, { assignment: "flee", goal, exit });

export const wave = (when: string, units: Post[], trigger: string | null = null): Wave => ({
  when,
  units,
  trigger,
});

export function fight(
  encounter: Pick<Encounter, "map" | "tasks" | "enemies" | "waves" | "shiftRound"> &
    Partial<Encounter>
): Encounter {
  const defaults = { layout: null, passage: at(5, 1), returnRound: 0, deadline: 0, streets: null };
  return { ...defaults, ...encounter };
}
