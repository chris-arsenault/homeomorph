import { useMemo, useState } from "react";
import { isWalk } from "../content/levels";
import { account } from "../content/story";
import { transition } from "../game/actions";
import { key, unitAt } from "../game/board";
import { dispatch } from "../game/campaign";
import type { Battle, Command, Point, Session } from "../game/types";
import { defaultOrder } from "./boardOrders";

function lastVisit({ battle, story }: Session) {
  if (!battle || !isWalk(battle.mission)) return;
  return battle.objectives.find(
    (task) => account(battle.mission, task.id, story)?.line === battle.log[battle.log.length - 1]
  )?.position;
}

function legalTargets(battle: Battle, difficulty: Session["difficulty"]) {
  const tiles = new Set<string>();
  if (!battle.activeId || battle.outcome !== "playing") return tiles;
  battle.tiles.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const point = { x, y };
      const command = defaultOrder({ battle, difficulty }, point);
      if (command && transition(battle, command, difficulty).legal) tiles.add(key(point));
    }
  });
  return tiles;
}

export function useBoardOrders(
  session: Session,
  battle: Battle,
  onChange: (session: Session) => void
) {
  const actor = battle.units.find((unit) => unit.id === battle.activeId) ?? null;
  const { difficulty } = session;
  const [focus, setFocus] = useState(
    () => lastVisit(session) ?? actor?.position ?? battle.units[0].position
  );
  const [hover, setHover] = useState<Point | null>(null);
  const [menuTile, setMenuTile] = useState<Point | null>(null);
  const [selectingTile, setSelectingTile] = useState(false);
  const target = menuTile ?? hover ?? focus;
  const order = actor && defaultOrder({ battle, difficulty }, target);
  const preview = order ? transition(battle, order, difficulty) : null;
  const reachable = useMemo(() => legalTargets(battle, difficulty), [battle, difficulty]);

  function locate(point: Point) {
    setFocus(point);
    setHover(null);
    const tile = document.getElementById(`tile-${key(point)}`);
    tile?.focus({ preventScroll: true });
    tile?.scrollIntoView({ block: "nearest", inline: "center" });
  }
  function command(value: Command) {
    const next = dispatch(session, value);
    if (next === session) return;
    onChange(next);
    if (value.type === "select")
      locate(battle.units.find((unit) => unit.id === value.unitId)!.position);
  }
  function openMenu(point: Point) {
    setFocus(point);
    setMenuTile(point);
    setSelectingTile(false);
  }
  function pick(point: Point) {
    setFocus(point);
    if (selectingTile) return openMenu(point);
    if (actor) {
      const value = defaultOrder({ battle, difficulty }, point);
      if (value) command(value);
    } else {
      const unit = unitAt(battle, point);
      if (unit?.side === "crew") command({ type: "select", unitId: unit.id });
    }
  }
  function chooseTile() {
    setSelectingTile(!selectingTile);
    if (!selectingTile) locate(focus);
  }
  return {
    actor,
    focus,
    target,
    order,
    preview,
    reachable,
    command,
    pick,
    locate,
    setFocus,
    setHover,
    openMenu,
    menuTile,
    setMenuTile,
    selectingTile,
    chooseTile,
  };
}
