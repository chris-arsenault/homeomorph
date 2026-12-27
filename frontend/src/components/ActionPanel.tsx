import { useLayoutEffect, useMemo, useRef } from "react";
import { isWalk } from "../content/levels";
import { story } from "../content/story";
import { core, getAbility } from "../game/abilities";
import { actionCost } from "../game/actions";
import { alive, movement, same, unitAt } from "../game/board";
import { forecastIntents } from "../game/intents";
import { workHint } from "../game/objectives";
import { endOutlook, freeOrder } from "../game/outlook";
import type { Battle, Command, Difficulty, Point, Session, Unit } from "../game/types";
import { UnitArt } from "./art/UnitArt";
import { abilitySlots, availableOrders, unitState } from "./boardOrders";
import { Portrait } from "./Portrait";
import type { useBoardOrders } from "./useBoardOrders";

type Orders = ReturnType<typeof useBoardOrders>;

function UnitInspection({ unit, battle }: Readonly<{ unit: Unit; battle: Battle }>) {
  const cast = Object.keys(story.data.cast).find((id) => story.data.cast[id].name === unit.name);
  const portrait = story.character(unit.template)?.portrait ? unit.template : cast;
  return (
    <div className="unit-inspection">
      {portrait && story.character(portrait)?.portrait ? (
        <Portrait id={portrait} />
      ) : (
        <span className="inspection-sprite" aria-hidden="true">
          <UnitArt template={unit.template} />
        </span>
      )}
      <div>
        <strong>{unit.name}</strong>
        <p>
          {unit.vitality}/{unit.maximumVitality} HP · {unitState(unit, battle.activeId)}
        </p>
        <p>
          Armor {unit.armor} · Power {unit.power} · Range {unit.range} · Move {movement(unit)}
        </p>
        {(unit.conditions.length > 0 || unit.guard > 0) && (
          <p>{[...unit.conditions, ...(unit.guard ? ["Guard"] : [])].join(" · ")}</p>
        )}
      </div>
    </div>
  );
}

function inspectedUnit(battle: Battle, target: Point) {
  return unitAt(battle, target) ?? battle.units.find((unit) => same(unit.position, target));
}

export function TileActions({
  battle,
  difficulty,
  target,
  actor,
  onCommand,
  onClose,
}: Readonly<{
  battle: Battle;
  difficulty: Difficulty;
  target: Point;
  actor: Unit | null;
  onCommand: (command: Command) => void;
  onClose: () => void;
}>) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => dialog.current?.showModal(), []);
  const choices = actor ? availableOrders({ battle, difficulty, actor }, target) : [];
  const unit = inspectedUnit(battle, target);
  const task = battle.objectives.find((objective) => same(objective.position, target));
  function close() {
    dialog.current?.close();
    onClose();
  }
  return (
    <dialog
      className="tile-actions"
      ref={dialog}
      aria-labelledby="tile-actions-heading"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header>
        <h2 id="tile-actions-heading">{task?.name ?? `Tile ${target.x}, ${target.y}`}</h2>
        <button type="button" onClick={close}>
          Close
        </button>
      </header>
      {unit && <UnitInspection unit={unit} battle={battle} />}
      {choices.map(({ command, label, cost, description, preview }) => (
        <button
          key={command.action}
          type="button"
          className="context-order"
          title={description}
          onClick={() => {
            close();
            onCommand(command);
          }}
        >
          <strong>{label}</strong>
          <span>{cost} AP</span>
          <small>{preview.message}</small>
        </button>
      ))}
      {choices.length === 0 && <p>No available actions here.</p>}
    </dialog>
  );
}

function EndActivation({
  battle,
  difficulty,
  onCommand,
}: Readonly<{
  battle: Battle;
  difficulty: Difficulty;
  onCommand: (command: Command) => void;
}>) {
  const { changes, outcome } = useMemo(() => endOutlook(battle, difficulty), [battle, difficulty]);
  return (
    <div className="end-order">
      {changes.length > 0 && (
        <div className={`end-preview ${outcome}`}>
          <strong>If you end now</strong>
          {changes.map((change) => (
            <div key={change}>{change}</div>
          ))}
        </div>
      )}
      <button className="primary" type="button" onClick={() => onCommand({ type: "end" })}>
        End activation{battle.ap > 0 && ` (−${battle.ap} AP)`}
      </button>
    </div>
  );
}

function CrewPicker({
  battle,
  onCommand,
}: Readonly<{
  battle: Battle;
  onCommand: (command: Command) => void;
}>) {
  return (
    <div className="crew-list">
      {battle.units
        .filter((unit) => unit.side === "crew")
        .map((unit) => (
          <button
            type="button"
            key={unit.id}
            disabled={!unit.ready || !alive(unit)}
            onClick={() => onCommand({ type: "select", unitId: unit.id })}
          >
            <Portrait id={unit.template} />
            <strong>{unit.name}</strong>
            <span>{unitState(unit, battle.activeId)}</span>
          </button>
        ))}
    </div>
  );
}

function Reaction({ before, after }: Readonly<{ before: Battle; after: Battle }>) {
  if (after.outcome === "won") return <strong>Completes the mission</strong>;
  const actor = after.units.find((unit) => unit.id === after.activeId);
  const current = forecastIntents(before)[0];
  const next = forecastIntents(after)[0];
  if (
    current &&
    (current.intent.unitId !== next?.intent.unitId || current.description !== next.description)
  )
    return (
      <p className="hostile">
        {next ? `Next · ${next.name} — ${next.description}` : "No enemy left to act."}
      </p>
    );
  return actor ? <p>{workHint(after, actor)}</p> : null;
}

function OrderPreview({ battle, orders }: Readonly<{ battle: Battle; orders: Orders }>) {
  const { preview, order, actor } = orders;
  if (!preview || !order || !actor || (battle.ap === 0 && !preview.legal)) return null;
  return (
    <div className={preview.legal ? "preview legal" : "preview"}>
      {preview.legal && <strong>{actionCost(actor, order.action)} AP</strong>}
      <p>{preview.message}</p>
      {preview.legal && <Reaction before={battle} after={preview.state} />}
    </div>
  );
}

function SkillReference({ actor }: Readonly<{ actor: Unit }>) {
  const skills = abilitySlots.slice(2).flatMap((id) => getAbility(actor, id) ?? []);
  return (
    <details>
      <summary>Skills</summary>
      {[...core[actor.template], ...skills].map((item) => (
        <p key={item.name}>
          <strong>{item.name}:</strong> {item.description}
        </p>
      ))}
    </details>
  );
}

function ActivationControls({
  battle,
  difficulty,
  actor,
  orders,
}: Readonly<{ battle: Battle; difficulty: Difficulty; actor: Unit; orders: Orders }>) {
  const free = useMemo(() => freeOrder(battle, difficulty), [battle, difficulty]);
  return (
    <>
      <OrderPreview battle={battle} orders={orders} />
      <EndActivation battle={battle} difficulty={difficulty} onCommand={orders.command} />
      <button
        className="tile-actions-mode"
        type="button"
        aria-pressed={orders.selectingTile}
        onClick={orders.chooseTile}
      >
        {orders.selectingTile ? "Choose a tile" : "Tile actions"}
        {free && !orders.selectingTile && " · free order available"}
      </button>
      {!isWalk(battle.mission) && <SkillReference actor={actor} />}
    </>
  );
}

export function ActionPanel({
  session,
  battle,
  orders,
}: Readonly<{
  session: Session;
  battle: Battle;
  orders: Orders;
}>) {
  const { actor, target } = orders;
  const unit = inspectedUnit(battle, target) ?? actor;
  const task = battle.objectives.find((objective) => same(objective.position, target));
  const walk = isWalk(battle.mission);
  return (
    <section className="panel action-panel" aria-labelledby="action-heading">
      <h2 id="action-heading">
        {actor ? `${actor.name} · ${battle.ap} AP` : "Choose a crew member"}
      </h2>
      {unit && <UnitInspection unit={unit} battle={battle} />}
      {task && !walk && (
        <p className="tile-objective">
          {task.name} · {task.progress}/{task.needed}
        </p>
      )}
      {actor ? (
        <ActivationControls
          battle={battle}
          difficulty={session.difficulty}
          actor={actor}
          orders={orders}
        />
      ) : (
        <CrewPicker battle={battle} onCommand={orders.command} />
      )}
    </section>
  );
}
