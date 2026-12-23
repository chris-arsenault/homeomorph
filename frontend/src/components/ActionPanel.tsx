import { useMemo } from "react";
import { endOutlook, freeOrder } from "../game/outlook";
import { FieldGuide } from "./FieldGuide";
import { workHint } from "../game/objectives";
import { Portrait } from "./Portrait";
import { core, getAbility, isPassive } from "../game/abilities";
import { WalkVoice } from "./Story";
import { isWalk } from "../content/testimony";
import { forecastIntents } from "../game/intents";
import { actionCost, transition } from "../game/actions";
import { alive, movement, same, tileAt } from "../game/board";
import type { Action, Battle, Command, Point, Session, Unit } from "../game/types";

const baseActions: readonly [Action, string, string][] = [
  ["move", "Move", "Choose a highlighted tile. You can stop on a numbered objective or beside it."],
  ["strike", "Strike", "Attack a standing enemy in range and line of sight."],
  ["interact", "Interact", "Choose a numbered objective on your tile or next to you."],
  ["guard", "Guard", "Reduce the next damaging strike by 1. Guard does not stack."],
  ["assist", "Assist", "Heal an adjacent ally and clear restraint."],
];
interface Props {
  session: Session;
  battle: Battle;
  action: Action;
  target: Point;
  onAction: (action: Action) => void;
  onCommand: (command: Command) => void;
}

const terrain: Record<string, string> = {
  "#": "Wall",
  ".": "Floor",
  c: "Cover · incoming damage −1",
  "+": "Turn threshold",
};
function Inspection({ battle, target }: Readonly<{ battle: Battle; target: Point }>) {
  const units = battle.units.filter((unit) => same(unit.position, target));
  const objective = battle.objectives.find((entry) => same(entry.position, target));
  return (
    <div className="inspection">
      <h3>
        Tile {target.x}, {target.y} · {terrain[tileAt(battle, target)]}
      </h3>
      {units.map((unit) => (
        <div key={unit.id}>
          <strong>{unit.name}</strong>
          <p>
            {unit.vitality}/{unit.maximumVitality} vitality · Armor {unit.armor} · Power{" "}
            {unit.power} · Range {unit.range} · Move {movement(unit)}
          </p>
          <p>
            {unit.surrendered ? "Surrendered" : unit.conditions.join(", ") || "No conditions"}
            {unit.guard ? " · Guard" : ""}
          </p>
        </div>
      ))}
      {objective && (
        <p>
          {objective.name}: {objective.progress}/{objective.needed}
        </p>
      )}
    </div>
  );
}

const abilityActions: Action[] = ["core1", "core2", "skill1", "skill2", "skill3"];

function readiness(unit: Unit) {
  if (!alive(unit)) return "Down";
  return unit.ready ? "Ready" : "Acted";
}

function EndPreview({ battle, session }: Pick<Props, "battle" | "session">) {
  const { changes, outcome } = useMemo(
    () => endOutlook(battle, session.difficulty),
    [battle, session.difficulty]
  );
  if (!changes.length) return null;
  return (
    <div className={`end-preview ${outcome}`} role="status">
      <strong>If you end now</strong>
      {changes.map((change) => (
        <div key={change}>{change}</div>
      ))}
    </div>
  );
}

function CrewPicker({ battle, onCommand }: Pick<Props, "battle" | "onCommand">) {
  return (
    <div className="crew-list">
      {battle.units
        .filter((unit) => unit.side === "crew")
        .map((unit) => (
          <button
            type="button"
            key={unit.id}
            disabled={
              Boolean(battle.activeId) ||
              !unit.ready ||
              !alive(unit) ||
              battle.outcome !== "playing"
            }
            onClick={() => onCommand({ type: "select", unitId: unit.id })}
          >
            <Portrait id={unit.template} />
            <strong>{unit.name}</strong>
            <span>
              {!isWalk(battle.mission) && `${unit.vitality}/${unit.maximumVitality} HP · `}
              {readiness(unit)}
            </span>
          </button>
        ))}
    </div>
  );
}

function Reaction({ before, after }: Readonly<{ before: Battle; after: Battle }>) {
  if (after.outcome === "won") return <strong>Completes the mission</strong>;
  const actor = after.units.find((unit) => unit.id === after.activeId)!;
  const help = workHint(after, actor);
  const current = forecastIntents(before)[0];
  const next = forecastIntents(after)[0];
  if (
    !current ||
    (current.intent.unitId === next?.intent.unitId && current.description === next.description)
  )
    return help ? <p>{help}</p> : null;
  return (
    <p className="hostile">
      {next ? `Next · ${next.name} — ${next.description}` : "No enemy left to act."}
    </p>
  );
}

function ActiveActions({
  session,
  battle,
  action,
  target,
  onAction,
  onCommand,
  actor,
}: Props & { actor: Unit }) {
  const command: Command = { type: "act", action, target };
  const preview = transition(battle, command, session.difficulty);
  const walk = isWalk(battle.mission);
  const options = [
    ...baseActions.filter(([id]) => !walk || id === "move" || id === "interact"),
    ...abilityActions.flatMap((id): [Action, string, string][] => {
      const item = getAbility(actor, id);
      if (walk && item?.id !== "traverse") return [];
      return item && !isPassive(item) ? [[id, item.name, item.description]] : [];
    }),
  ];
  const selected = options.find(([id]) => id === action) ?? baseActions[0];
  const free = useMemo(() => freeOrder(battle, session.difficulty), [battle, session.difficulty]);
  const spent = battle.ap === 0 && !free;
  return (
    <>
      <div className="action-options" role="group" aria-label="Choose action">
        {options.map(([id, name, description]) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === action}
            title={description}
            disabled={battle.ap === 0 ? id !== free : actionCost(actor, id) > battle.ap}
            onClick={() => onAction(id)}
          >
            {name} <small>{actionCost(actor, id)} AP</small>
          </button>
        ))}
      </div>
      <div className="order">
        <div className={preview.legal ? "preview legal" : "preview"} aria-live="polite">
          <p>
            {spent
              ? "Both points spent. End this activation to continue."
              : previewHint(preview, action, actor, target)}
          </p>
          {preview.legal && <Reaction before={battle} after={preview.state} />}
        </div>
        <EndPreview battle={battle} session={session} />
        <div className="commit">
          {!spent && (
            <button
              className="primary"
              type="button"
              disabled={!preview.legal}
              onClick={() => onCommand(command)}
            >
              Confirm {selected[1]}
            </button>
          )}
          <button
            type="button"
            className={spent ? "primary" : ""}
            onClick={() => onCommand({ type: "end" })}
          >
            End activation{battle.ap > 0 && ` (−${battle.ap} AP)`}
          </button>
        </div>
      </div>
      {!spent && <p className="action-description">{selected[2]}</p>}
    </>
  );
}

function previewHint(
  preview: { legal: boolean; message: string },
  action: Action,
  actor: Unit,
  target: Point
) {
  if (
    !preview.legal &&
    action === "move" &&
    actor.position.x === target.x &&
    actor.position.y === target.y
  )
    return `${actor.name} can move up to ${movement(actor)} tiles for 1 AP.`;
  return preview.message;
}

function SkillReference({ actor }: Readonly<{ actor: Unit }>) {
  const passives = abilityActions
    .map((id) => getAbility(actor, id))
    .filter((item) => item && isPassive(item));
  return (
    <details>
      <summary>Core kit and passive skills</summary>
      {[...core[actor.template], ...passives].map((item) => (
        <p key={item!.name}>
          <strong>{item!.name}:</strong> {item!.description}
        </p>
      ))}
    </details>
  );
}

export function ActionPanel(props: Props) {
  const { battle, target, onCommand } = props;
  const actor = battle.units.find((unit) => unit.id === battle.activeId);
  return (
    <section className="panel action-panel" aria-labelledby="action-heading">
      <WalkVoice session={props.session} battle={battle} target={target} />
      {actor && !isWalk(battle.mission) && <Portrait id={actor.template} />}
      <p className="eyebrow">Crew Seven</p>
      <h2 id="action-heading">
        {actor ? actor.name + " · " + battle.ap + " AP" : "Choose a crew member"}
      </h2>
      {actor ? (
        <ActiveActions {...props} actor={actor} />
      ) : (
        <>
          <CrewPicker battle={battle} onCommand={onCommand} />
          <FieldGuide battle={battle} />
        </>
      )}
      {!isWalk(battle.mission) && (
        <>
          <Inspection battle={battle} target={target} />
          {actor && <SkillReference actor={actor} />}
        </>
      )}
    </section>
  );
}
