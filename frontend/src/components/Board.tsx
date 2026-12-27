import { useLayoutEffect, useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";
import type { BanterLine } from "../content/story";
import { alive, key, same, boardSize, tileAt, unitAt, pathTo } from "../game/board";
import { intentBlock } from "../game/intents";
import { encounters } from "../content/encounters";
import { contesting } from "../game/objectives";
import type { Battle, Intent, Objective, Point, Unit } from "../game/types";
import { useBoardFeedback } from "./art/useBoardFeedback";
import { paint } from "./art/environment";
import { UnitArt } from "./art/UnitArt";
import { unitState } from "./boardOrders";
import type { useBoardOrders } from "./useBoardOrders";
import "./Board.css";

interface Props {
  finds: string[];
  banter: BanterLine | null;
  battle: Battle;
  intent: Intent | null;
  orders: Pick<
    ReturnType<typeof useBoardOrders>,
    | "focus"
    | "target"
    | "order"
    | "menuTile"
    | "reachable"
    | "setFocus"
    | "setHover"
    | "pick"
    | "openMenu"
  >;
}
const cellsOf = (tiles: readonly string[]): Point[] =>
  tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y })));

const terrain: Record<string, string> = {
  "#": "wall",
  ".": "floor",
  c: "cover, damage reduced by 1",
  "+": "Turn threshold",
};

function describeUnit(unit: Unit, activeId: Battle["activeId"]) {
  return [
    unit.name,
    unitState(unit, activeId),
    `${unit.vitality} vitality`,
    unit.guard ? "guard" : "",
    unit.leading ? "leading a family" : "",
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
    battle.incoming.some((entry) => same(entry.post.position, point)) ? "Opponent arriving" : "",
    groundMarks(battle, point)["street-closed"] ? "Closed street" : "",
    groundMarks(battle, point)["street-plate"] ? "Street plate" : "",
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
      {unit.leading && <span className="unit-guard">+2</span>}
      {unit.conditions.length > 0 && <span className="unit-status">!</span>}
      <span className="unit-health">{unit.surrendered ? "SAFE" : unit.vitality}</span>
    </span>
  );
}

function blocked(battle: Battle, task: Objective) {
  return ["breach", "hold", "escort"].includes(task.kind) && contesting(battle, task).length > 0;
}

const has = (points: readonly Point[], point: Point) => points.some((p) => same(p, point));

/** Marks under a unit: plates, closed streets, the tram line and announced arrivals. */
function groundMarks(battle: Battle, point: Point) {
  const { streets, tasks } = encounters[battle.mission];
  const all = streets?.streets ?? [];
  const plates = all.flatMap((street) => (street.kind === "plate" ? street.plates : []));
  const gates = all.map((street) => street.gate);
  const track = tasks.flatMap((task) => task.track);
  const down = has(track, { x: point.x, y: point.y - 1 });
  const arrivals = battle.incoming.map((entry) => entry.post.position);
  return {
    "street-plate": has(plates, point),
    "street-closed": has(gates, point) && tileAt(battle, point) === "#",
    "tram-line": has(track, point) && !down,
    "tram-line down": has(track, point) && down,
    "arrival-mark": has(arrivals, point),
  };
}

function GroundMarks({ battle, point }: Readonly<{ battle: Battle; point: Point }>) {
  return Object.entries(groundMarks(battle, point))
    .filter(([, shown]) => shown)
    .map(([name]) => <span key={name} className={name} />);
}

function cellContent(battle: Battle, point: Point) {
  const unit = unitAt(battle, point) ?? battle.units.find((u) => same(u.position, point));
  const index = battle.objectives.findIndex((o) => same(o.position, point));
  const objective = battle.objectives[index];
  const done = objective && objective.progress >= objective.needed;
  return (
    <>
      <GroundMarks battle={battle} point={point} />
      {unit && <Token unit={unit} active={unit.id === battle.activeId} />}
      {objective && (
        <span
          className={`objective-token ${done ? "complete" : ""} ${blocked(battle, objective) ? "blocked" : ""}`}
        >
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
  const { width, height } = boardSize(battle);
  return <canvas ref={canvas} width={width * 128} height={height * 128} aria-hidden="true" />;
}

function route(points: Point[]) {
  return points.map((p) => `${p.x + 0.5},${p.y + 0.5}`).join(" ");
}

function movementRoute({ battle, orders }: Props) {
  const { target, order, reachable } = orders;
  const actor = battle.units.find((u) => u.id === battle.activeId);
  const { width, height } = boardSize(battle);
  const move =
    actor && order?.action === "move" && reachable.has(key(target))
      ? pathTo(battle, actor, target, width * height)
      : null;
  return actor && move ? (
    <polyline className="move-route" points={route([actor.position, ...move])} />
  ) : null;
}

function Routes(props: Props) {
  const { battle, intent } = props;
  const enemy = battle.units.find((u) => u.id === intent?.unitId);
  const plan = intent && !intentBlock(battle, intent) ? intent : null;
  const { width, height } = boardSize(battle);
  const victim = plan?.action === "strike" && battle.units.find((u) => u.id === plan.targetId);
  return (
    <svg className="routes" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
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

function cellClasses({ orders, intent, battle }: Props, point: Point) {
  const { target, reachable } = orders;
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

function tileButton(target: EventTarget | null) {
  return target instanceof Element ? target.closest<HTMLButtonElement>(".board-cell") : null;
}

function bubbleEdge(x: number, width: number) {
  if (x < 3) return "left";
  return x > width - 4 ? "right" : "middle";
}

function BoardCells({
  board,
  cells,
  banter,
  onNavigate,
}: Readonly<{
  board: Props;
  cells: readonly Point[];
  banter: (BanterLine & { position: Point }) | null;
  onNavigate: (event: KeyboardEvent<HTMLButtonElement>) => void;
}>) {
  const { battle, finds } = board;
  const { focus, setFocus, pick, menuTile } = board.orders;
  return (
    <>
      {cells.map((point, index) => (
        <button
          key={key(point)}
          type="button"
          id={`tile-${key(point)}`}
          data-index={index}
          tabIndex={same(point, focus) ? 0 : -1}
          className={cellClasses(board, point)}
          aria-label={tileLabel(battle, point) + (finds.includes(key(point)) ? " Field find" : "")}
          onKeyDown={onNavigate}
          data-context={menuTile && same(point, menuTile) ? "" : undefined}
          aria-pressed={same(point, focus)}
          onClick={() => pick(point)}
          onFocus={() => setFocus(point)}
        >
          {cellContent(battle, point)}
          {banter && same(banter.position, point) && (
            <span
              className="banter-bubble"
              data-edge={bubbleEdge(point.x, boardSize(battle).width)}
              data-below={point.y < 2}
              aria-hidden="true"
            >
              {banter.text}
            </span>
          )}
          {finds.includes(key(point)) && <span className="find-mark">✧</span>}
        </button>
      ))}
    </>
  );
}

export function Board(props: Props) {
  const { battle } = props;
  const { setHover, openMenu } = props.orders;
  const speaker = battle.units.find(
    (unit) => unit.template === props.banter?.speaker && alive(unit)
  );
  const bubble = props.banter && speaker ? { ...props.banter, position: speaker.position } : null;
  const { width } = boardSize(battle);
  const layout = battle.tiles.join("/");
  const cells = useMemo(() => cellsOf(layout.split("/")), [layout]);
  const grid = useRef<HTMLDivElement>(null);
  useBoardFeedback(grid, battle);
  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const current = cells[Number(event.currentTarget.dataset.index)];
    if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      openMenu(current);
      return;
    }
    const arrows: Record<string, Point> = {
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
    };
    const offset = arrows[event.key];
    if (!offset) return;
    event.preventDefault();
    setHover(null);
    const x = current.x + offset.x;
    const y = current.y + offset.y;
    if (x >= 0 && x < width) grid.current?.querySelectorAll("button")[y * width + x]?.focus();
  }
  return (
    <div className="board-scroll">
      <div className={width > 12 ? "board-surface wide" : "board-surface"}>
        <Terrain battle={battle} />
        <Routes {...props} />
        <div
          className="board-grid"
          ref={grid}
          role="group"
          aria-label="Tactical board. Arrow keys inspect. Enter acts. Shift F10 opens tile actions."
          onPointerLeave={() => setHover(null)}
          onPointerOver={(event) => {
            const tile = tileButton(event.target);
            if (tile && event.pointerType !== "touch") setHover(cells[Number(tile.dataset.index)]);
          }}
          onContextMenu={(event) => {
            const tile = tileButton(event.target);
            if (!tile) return;
            event.preventDefault();
            tile.focus({ preventScroll: true });
            openMenu(cells[Number(tile.dataset.index)]);
          }}
        >
          <BoardCells board={props} cells={cells} banter={bubble} onNavigate={navigate} />
        </div>
        <span className="board-announcer" role="status">
          {speaker && props.banter ? `${speaker.name}: ${props.banter.text}` : ""}
        </span>
      </div>
    </div>
  );
}
