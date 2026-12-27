import { encounters } from "../content/encounters";
import { alive, neighbors, setTile, tileAt } from "./board";
import { complete } from "./objectives";
import type { Battle, Point } from "./types";

function heal(battle: Battle) {
  const [hurt] = battle.units
    .filter((unit) => unit.side === "crew" && alive(unit))
    .sort((a, b) => a.vitality - a.maximumVitality - (b.vitality - b.maximumVitality));
  if (!hurt || hurt.vitality === hurt.maximumVitality) return;
  const gain = Math.min(2, hurt.maximumVitality - hurt.vitality);
  hurt.vitality += gain;
  battle.log.push(`The medic patches up ${hurt.name}: +${gain} vitality.`);
}

function buildCover(battle: Battle, position: Point) {
  for (const point of [position, ...neighbors(position)])
    if (tileAt(battle, point) === ".") setTile(battle, point, "c");
  battle.log.push("The clinic lift comes up as cover around the marker.");
}

/** Optional objectives help in the fight where they are earned. */
export function rewardCrew(before: Battle, after: Battle) {
  after.objectives.forEach((task, index) => {
    if (!complete(task) || complete(before.objectives[index])) return;
    const { reward } = encounters[after.mission].tasks[index];
    if (reward === "heal") heal(after);
    if (reward === "cover") buildCover(after, task.position);
  });
}
