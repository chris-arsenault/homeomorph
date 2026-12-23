import { alive, coverFor, distance, key, movement, neighbors, open, same, visible } from "./board";
import type { Battle, Intent, Point, Unit } from "./types";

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
    battle.objectives.some(
      (o) => o.progress < o.needed && distance(o.position, unit.position) <= 1
    );
  return crew.sort((a, b) => {
    // Auxiliaries know the evacuation stops. They try to intercept workers there first.
    if (enemy.template === "departure-auxiliary" && atWork(a) !== atWork(b))
      return atWork(a) ? -1 : 1;
    return distance(a.position, enemy.position) - distance(b.position, enemy.position);
  });
}

function planEnemy(battle: Battle, enemy: Unit, reserved: Set<string>): Intent {
  const crew = targets(battle, enemy);
  const plan: Intent = {
    unitId: enemy.id,
    destination: enemy.position,
    targetId: crew[0]?.id ?? null,
    action: "guard",
    path: [],
    aim: null,
  };
  if (!crew.length) return plan;
  if (enemy.template === "lock-engineer" && battle.mission >= 6) return { ...plan, action: "lock" };
  const posts = reachablePosts(battle, enemy, reserved);
  for (const target of crew) {
    const post = firingPost(battle, enemy, posts, target);
    if (!post) continue;
    return {
      ...plan,
      action: "strike",
      destination: post.point,
      path: post.path,
      targetId: target.id,
      aim: enemy.template === "surveyor" ? { ...target.position } : null,
    };
  }
  const range = (post: Post) => distance(post.point, crew[0].position);
  const advance = posts.sort((a, b) => range(a) - range(b))[0];
  return { ...plan, destination: advance.point, path: advance.path };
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
