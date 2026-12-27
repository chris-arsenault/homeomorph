import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";
import { boardSize, pathTo, same } from "../../game/board";
import type { Battle, Point, Unit } from "../../game/types";

// Rewind restores a ready crew without an active actor. A regular activation
// instead leaves its actor spent, unless it also advanced the round.
function committed(before: Battle, after: Battle) {
  if (!before.activeId || before.outcome !== "playing" || before.mission !== after.mission)
    return false;
  if (after.round !== before.round) return after.round === before.round + 1;
  if (after.activeId) return before.activeId === after.activeId;
  return after.units.find((unit) => unit.id === before.activeId)?.ready === false;
}

function walk(before: Battle, old: Unit, end: Point) {
  const order = before.intents.find((plan) => plan.unitId === old.id);
  if (order && same(order.destination, end)) return order.path;
  const { width, height } = boardSize(before);
  return pathTo(before, old, end, width * height);
}

function travel(token: Element, before: Battle, old: Unit, end: Point, stride: number) {
  const steps = walk(before, old, end);
  if (!steps) return token.animate([{ opacity: 0 }, { opacity: 1 }], 180);
  const frames = [old.position, ...steps].map(({ x, y }) => ({
    transform: `translate(${(x - end.x) * stride}px,${(y - end.y) * stride}px)`,
    zIndex: 4,
  }));
  return token.animate(frames, {
    duration: Math.min(460, 90 + steps.length * 65),
    easing: "ease-in-out",
  });
}

function flash(element: Element, color: string) {
  return element.animate(
    [
      { boxShadow: `0 0 0 2px ${color}`, filter: "brightness(1.1)" },
      { boxShadow: `0 0 0 6px ${color}`, filter: "brightness(1.4)", offset: 0.28 },
      { boxShadow: `0 0 10px 9px ${color}00`, filter: "brightness(1)" },
    ],
    340
  );
}

function shiftFeedback(before: Battle, after: Battle, at: (point: Point) => Element) {
  return after.tiles.flatMap((row, y) =>
    [...row].flatMap((tile, x) => {
      if (tile === before.tiles[y][x]) return [];
      return at({ x, y }).animate(
        [
          { backgroundColor: "#d7a5ff", boxShadow: "inset 0 0 0 6px #7542ae" },
          { backgroundColor: "transparent", boxShadow: "inset 0 0 0 0 transparent" },
        ],
        620
      );
    })
  );
}
function animateChanges(board: HTMLElement, before: Battle, after: Battle) {
  const { width } = boardSize(after);
  const at = ({ x, y }: Point) => board.children[y * width + x];
  const animations: Animation[] = [];
  const stride = board.getBoundingClientRect().width / width;
  animateUnits(before, after, at, stride, animations);
  after.objectives.forEach((task, index) => {
    if (task.progress <= before.objectives[index].progress) return;
    const marker = at(task.position).querySelector(".objective-token");
    if (marker)
      animations.push(flash(marker, task.progress === task.needed ? "#54f3ab" : "#ffce6c"));
  });
  if (after.round !== before.round) animations.push(...shiftFeedback(before, after, at));
  return () => animations.forEach((animation) => animation.finish());
}

export function useBoardFeedback(grid: RefObject<HTMLDivElement | null>, battle: Battle) {
  const previous = useRef(battle);
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = battle;
    const board = grid.current;
    if (
      !board ||
      typeof board.animate !== "function" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    )
      return;
    if (before !== battle && committed(before, battle))
      return animateChanges(board, before, battle);
  }, [battle, grid]);
}

function animateUnits(
  before: Battle,
  after: Battle,
  at: (p: Point) => Element,
  stride: number,
  animations: Animation[]
) {
  for (const unit of after.units) {
    const old = before.units.find((entry) => entry.id === unit.id);
    const token = at(unit.position).querySelector<HTMLElement>(".unit-token");
    if (!old || token?.dataset.unit !== unit.id) continue;
    if (!same(old.position, unit.position))
      animations.push(travel(token, before, old, unit.position, stride));
    if (old.vitality !== unit.vitality)
      animations.push(flash(token, unit.vitality > old.vitality ? "#54f3ab" : "#fc5537"));
  }
}
