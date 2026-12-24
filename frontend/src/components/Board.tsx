import { useLayoutEffect, useRef } from "react";
import type { KeyboardEvent } from "react";
import { alive, key, same, tileAt, unitAt, WIDTH, HEIGHT, pathTo } from "../game/board";
import { intentBlock } from "../game/intents";
import type { Action, Battle, Intent, Point, Unit } from "../game/types";
import { useBoardFeedback } from "./art/useBoardFeedback";
import { paint } from "./art/environment";
import { UnitArt } from "./art/UnitArt";
import "./Board.css";

interface Props {
  finds: string[];
  battle: Battle;
  target: Point;
  action: Action;
  intent: Intent | null;
  reachable: Set<string>;
  onTarget: (point: Point) => void;
  onPick: (point: Point) => void;
}
const cells = Array.from({ length: WIDTH * HEIGHT }, (_, index) => ({
  x: index % WIDTH,
  y: Math.floor(index / WIDTH),
}));

const terrain: Record<string, string> = {
  "#": "wall",
  ".": "floor",
  c: "cover, damage reduced by 1",
  "+": "Turn threshold",
};

function unitState(unit: Unit, activeId: Battle["activeId"]) {
  if (unit.surrendered) return "surrendered";
  if (!alive(unit)) return unit.kind === "human" ? "incapacitated" : "disabled";
  if (unit.id === activeId) return "active";
  return unit.ready ? "ready" : "acted";
}

function describeUnit(unit: Unit, activeId: Battle["activeId"]) {
  return [
    unit.name,
    unitState(unit, activeId),
    `${unit.vitality} vitality`,
    unit.guard ? "guard" : "",
    ...unit.conditions,
  ]
    .filter(Boolean)
    .join(", ");
}

function tileLabel(battle: Battle, point: Point) {
  const units = battle.units.filter((unit) => same(unit.position, point));
  const objective = battle.objectives.find((entry) => same(entry.position, point));
  const info = [
    ...units.map((unit) => describeUnit(unit, battle.activeId)),
    objective ? `${objective.name}, ${objective.progress}/${objective.needed}` : "",
  ];
  return `${point.x}, ${point.y}: ${terrain[tileAt(battle, point)]}. ${info.join(" ")}`;
}

function Token({ unit, active }: Readonly<{ unit: Unit; active: boolean }>) {
  const ready = unit.ready ? "ready" : "spent";
  const state = active ? "active" : ready;
  return (
    <span
      data-unit={unit.id}
      className={`unit-token ${unit.side} ${alive(unit) ? state : "fallen"}`}
    >
      <UnitArt template={unit.template} />
      {unit.guard > 0 && <span className="unit-guard">G</span>}
      {unit.conditions.length > 0 && <span className="unit-status">!</span>}
      <span className="unit-health">{unit.surrendered ? "SAFE" : unit.vitality}</span>
    </span>
  );
}

function cellContent(battle: Battle, point: Point) {
  const unit = unitAt(battle, point) ?? battle.units.find((u) => same(u.position, point));
  const index = battle.objectives.findIndex((o) => same(o.position, point));
  const objective = battle.objectives[index];
  const done = objective && objective.progress >= objective.needed;
  return (
    <>
      {unit && <Token unit={unit} active={unit.id === battle.activeId} />}
      {objective && (
        <span className={`objective-token ${done ? "complete" : ""}`}>
          <span>{done ? "✓" : index + 1}</span>
        </span>
      )}
    </>
  );
}

function Terrain({ battle }: Readonly<{ battle: Battle }>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (context) paint(context, battle);
  }, [battle]);
  return <canvas ref={canvas} width={WIDTH * 128} height={HEIGHT * 128} aria-hidden="true" />;
}

function route(points: Point[]) {
  return points.map((p) => `${p.x + 0.5},${p.y + 0.5}`).join(" ");
}

function movementRoute({ battle, target, action, reachable }: Props) {
  const actor = battle.units.find((u) => u.id === battle.activeId);
  const move =
    actor && action === "move" && reachable.has(key(target))
      ? pathTo(battle, actor, target, WIDTH * HEIGHT)
      : null;
  return actor && move ? (
    <polyline className="move-route" points={route([actor.position, ...move])} />
  ) : null;
}

function Routes(props: Props) {
  const { battle, intent } = props;
  const enemy = battle.units.find((u) => u.id === intent?.unitId);
  const plan = intent && !intentBlock(battle, intent) ? intent : null;
  const victim = plan?.action === "strike" && battle.units.find((u) => u.id === plan.targetId);
  return (
    <svg className="routes" viewBox="0 0 12 9" aria-hidden="true">
      {enemy && plan && (
        <polyline className="enemy-route" points={route([enemy.position, ...plan.path])} />
      )}
      {victim && plan && (
        <polyline className="attack-route" points={route([plan.destination, victim.position])} />
      )}
      {movementRoute(props)}
    </svg>
  );
}

function cellClasses({ target, reachable, intent, battle }: Props, point: Point) {
  const unit = unitAt(battle, point);
  return [
    "board-cell",
    same(point, target) && "target",
    reachable.has(key(point)) && "reachable",
    unit && unit.id === intent?.unitId && "next-enemy",
    tileAt(battle, point) === "#" && "wall",
  ]
    .filter(Boolean)
    .join(" ");
}

export function Board(props: Props) {
  const { battle, target, onTarget, onPick } = props;
  const grid = useRef<HTMLDivElement>(null);
  useBoardFeedback(grid, battle);
  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const arrows: Record<string, Point> = {
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
    };
    const offset = arrows[event.key];
    if (!offset) return;
    event.preventDefault();
    const current = cells[Number(event.currentTarget.dataset.index)];
    const x = current.x + offset.x;
    const y = current.y + offset.y;
    if (x >= 0 && x < WIDTH) grid.current?.querySelectorAll("button")[y * WIDTH + x]?.focus();
  }
  return (
    <div className="board-scroll">
      <div className="board-surface">
        <Terrain battle={battle} />
        <Routes {...props} />
        <div
          className="board-grid"
          ref={grid}
          role="group"
          aria-label="Tactical board. Arrow keys inspect tiles. Enter selects a crew member or target. Tab to confirm."
        >
          {cells.map((point, index) => (
            <button
              key={key(point)}
              type="button"
              id={`tile-${key(point)}`}
              data-index={index}
              tabIndex={same(point, target) ? 0 : -1}
              className={cellClasses(props, point)}
              aria-label={
                tileLabel(battle, point) + (props.finds.includes(key(point)) ? " Field find" : "")
              }
              title={tileLabel(battle, point)}
              onKeyDown={navigate}
              aria-pressed={same(point, target)}
              onClick={() => onPick(point)}
              onFocus={() => onTarget(point)}
            >
              {cellContent(battle, point)}
              {props.finds.includes(key(point)) && <span className="find-mark">✧</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
