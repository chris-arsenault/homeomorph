import { alive, coverFor, distance, key, movement, neighbors, open, same, tileAt } from "./board";
import { visible } from "./board";
import { complete, findTask, primaries, prerequisite, vulnerable } from "./objectives";
import type { Battle, Intent, Objective, Point, Unit } from "./types";

interface Post {
  point: Point;
  path: Point[];
}

// Reserve earlier destinations without counting on any hostile unit vacating its tile.
// A crew member can still invalidate the published plan before it resolves.
function reachablePosts(battle: Battle, enemy: Unit, reserved: Set<string>) {
  const posts: Post[] = [{ point: enemy.position, path: [] }];
  const seen = new Set([key(enemy.position)]);
  for (const post of posts) {
    if (post.path.length >= movement(enemy)) continue;
    for (const point of neighbors(post.point)) {
      if (seen.has(key(point)) || reserved.has(key(point)) || !open(battle, point)) continue;
      seen.add(key(point));
      posts.push({ point, path: [...post.path, point] });
    }
  }
  return posts;
}

/** Walking distance from every tile to the nearest goal, ignoring people. */
export function corridors(battle: Battle, goals: readonly Point[]) {
  const queue = goals.filter((point) => tileAt(battle, point) !== "#");
  const costs = new Map(queue.map((point) => [key(point), 0]));
  for (const point of queue) {
    for (const near of neighbors(point)) {
      if (costs.has(key(near)) || tileAt(battle, near) === "#") continue;
      costs.set(key(near), costs.get(key(point))! + 1);
      queue.push(near);
    }
  }
  return costs;
}

function inRange(battle: Battle, enemy: Unit, post: Post, target: Unit) {
  return (
    distance(post.point, target.position) <= enemy.range &&
    visible(battle, post.point, target.position)
  );
}

function firingPost(battle: Battle, enemy: Unit, posts: Post[], target: Unit) {
  if (inRange(battle, enemy, posts[0], target)) return posts[0];
  const viable = posts.filter((post) => inRange(battle, enemy, post, target));
  function safety({ point }: Post) {
    return (
      coverFor(battle, { ...enemy, position: point }) * enemy.range +
      distance(point, target.position)
    );
  }
  return viable.sort((a, b) => safety(b) - safety(a))[0];
}

function targets(battle: Battle, enemy: Unit) {
  const crew = battle.units.filter((unit) => unit.side === "crew" && alive(unit));
  const atWork = (unit: Unit) =>
    battle.objectives.some((o) => !complete(o) && distance(o.position, unit.position) <= 1);
  return crew.sort((a, b) => {
    // Auxiliaries know the evacuation stops. They try to intercept workers there first.
    if (enemy.template === "departure-auxiliary" && atWork(a) !== atWork(b))
      return atWork(a) ? -1 : 1;
    return distance(a.position, enemy.position) - distance(b.position, enemy.position);
  });
}

/** The objective a contester is after now. Finished work sends them to the next one. */
export function contestGoal(battle: Battle, enemy: Unit): Objective | undefined {
  if (enemy.assignment !== "contest") return;
  const available = (task: Objective) =>
    vulnerable(battle, task) || (!complete(task) && !prerequisite(battle, task));
  const own = findTask(battle, enemy.goal);
  if (own && available(own)) return own;
  return primaries(battle).find((task) => task.kind !== "defeat" && available(task));
}

function guarding(battle: Battle, enemy: Unit) {
  const task = findTask(battle, enemy.goal);
  return enemy.assignment === "guard" && (!task || !complete(task));
}

function nearest(posts: Post[], costs: Map<string, number>) {
  const cost = ({ point }: Post) => costs.get(key(point)) ?? 100;
  return [...posts].sort((a, b) => cost(a) - cost(b) || a.path.length - b.path.length)[0];
}

type Plan = Omit<Intent, "action"> & { action: Intent["action"] };

function moveTo(plan: Plan, post: Post): Plan {
  return { ...plan, destination: post.point, path: post.path };
}

function shoot(battle: Battle, enemy: Unit, crew: Unit[], posts: Post[], plan: Plan) {
  for (const target of crew) {
    const post = firingPost(battle, enemy, posts, target);
    if (!post) continue;
    const aim = enemy.template === "surveyor" ? { ...target.position } : null;
    return { ...moveTo(plan, post), action: "strike" as const, targetId: target.id, aim };
  }
}

function contestPlan(
  battle: Battle,
  enemy: Unit,
  task: Objective,
  posts: Post[],
  plan: Plan,
  crew: Unit[]
) {
  const zone = posts.filter((post) => distance(post.point, task.position) <= 1);
  if (!zone.length) return moveTo(plan, nearest(posts, corridors(battle, [task.position])));
  const held = distance(enemy.position, task.position) <= 1 ? [posts[0]] : zone;
  if (vulnerable(battle, task))
    return { ...moveTo(plan, held[0]), action: "sabotage" as const, targetId: task.id };
  return shoot(battle, enemy, crew, held, plan) ?? moveTo(plan, held[0]);
}

function planEnemy(battle: Battle, enemy: Unit, reserved: Set<string>): Intent {
  const crew = targets(battle, enemy);
  const plan: Plan = {
    unitId: enemy.id,
    destination: enemy.position,
    targetId: crew[0]?.id ?? null,
    action: "guard",
    path: [],
    aim: null,
  };
  if (!crew.length) return plan;
  if (enemy.template === "lock-engineer") return { ...plan, action: "lock" };
  const posts = reachablePosts(battle, enemy, reserved);
  if (enemy.assignment === "flee" && enemy.exit)
    return moveTo(plan, nearest(posts, corridors(battle, [enemy.exit])));
  const goal = contestGoal(battle, enemy);
  if (goal) return contestPlan(battle, enemy, goal, posts, plan, crew);
  const shot = shoot(battle, enemy, crew, posts, plan);
  if (shot) return shot;
  if (guarding(battle, enemy)) return plan;
  return moveTo(
    plan,
    nearest(
      posts,
      corridors(
        battle,
        crew.map((unit) => unit.position)
      )
    )
  );
}

export function declareIntents(battle: Battle): void {
  const reserved = new Set<string>();
  battle.intents = [];
  for (const unit of battle.units) {
    if (unit.side !== "enemy" || !alive(unit) || !unit.ready) continue;
    const intent = planEnemy(battle, unit, reserved);
    battle.intents.push(intent);
    if (!same(intent.destination, unit.position)) reserved.add(key(intent.destination));
  }
}
