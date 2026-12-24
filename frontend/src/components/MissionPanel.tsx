import { optionalDeadline } from "../game/objectives";
import { ObjectiveNote, OngoingObjective } from "./FieldGuide";
import { isWalk } from "../content/levels";
import { briefing } from "../content/story";
import { key, unitAt } from "../game/board";
import { encounters } from "../content/encounters";
import type { forecastIntents } from "../game/intents";
import { displacement, shiftPoint } from "../game/turns";
import { Finds } from "./Incidental";
import type { Session, Battle, Difficulty, Point } from "../game/types";

interface Props {
  session: Session;
  onChange: (s: Session) => void;
  battle: Battle;
  difficulty: Difficulty;
  queue: ReturnType<typeof forecastIntents>;
  onLocate: (point: Point) => void;
}
export function MissionPanel({ session, onChange, battle, difficulty, queue, onLocate }: Props) {
  const encounter = encounters[battle.mission];
  const cutoff = optionalDeadline(battle, difficulty);
  return (
    <aside className="mission-sidebar">
      <section className="panel">
        <h2>{isWalk(battle.mission) ? "People to find" : "Objectives"}</h2>
        <ul className="objectives">
          {battle.objectives.map((objective, index) => (
            <li key={objective.id} className={objective.progress >= objective.needed ? "done" : ""}>
              <button type="button" onClick={() => onLocate(objective.position)}>
                <span className="marker">
                  {objective.progress >= objective.needed ? "✓" : index + 1}
                </span>
                {objective.name}
                {!isWalk(battle.mission) && (
                  <strong>
                    {objective.progress}/{objective.needed}
                  </strong>
                )}
              </button>
              <ObjectiveNote battle={battle} task={objective} />
              {objective.optional && objective.progress < objective.needed && (
                <small>
                  Optional · {battle.round > cutoff ? "closed" : `through round ${cutoff}`}
                </small>
              )}
            </li>
          ))}
        </ul>
        <OngoingObjective battle={battle} difficulty={difficulty} />
      </section>
      <Finds session={session} onChange={onChange} />
      {encounter.shiftRound > 0 && <Forecast battle={battle} difficulty={difficulty} />}
      {queue.length > 0 && (
        <IntentQueue battle={battle} difficulty={difficulty} queue={queue} onLocate={onLocate} />
      )}
      <details className="panel briefing-notes">
        <summary>Briefing &amp; controls</summary>
        <p>{briefing(battle.mission, battle.route).brief}</p>
        <p>{briefing(battle.mission, battle.route).instructions}</p>
        {isWalk(battle.mission) ? (
          <p>Select a completed visit to listen again.</p>
        ) : (
          <>
            <p>
              Interact from the marker or next to it. A standing partner within one tile of the
              marker gives 2 progress instead of 1, even after acting. Optional work must finish
              before the last required task.
            </p>
            <p>
              Braced or trapped crew keep an occupied threshold open. Occupied reinforcement entries
              delay arrival.
            </p>
          </>
        )}
        <p>
          Arrows inspect tiles. Enter selects. Tab to the action panel to confirm or end an
          activation. Rewind restores the start of the last activation.
        </p>
      </details>
    </aside>
  );
}

function shiftNotice(battle: Battle) {
  const shift = shiftPoint(battle);
  const displaced = displacement(battle);
  const occupant = unitAt(battle, shift);
  const closure =
    occupant && !displaced ? `${occupant.name} keeps ${key(shift)} open.` : `${key(shift)} closes.`;
  const move = displaced && occupant ? ` ${occupant.name} moves to ${key(displaced)}.` : "";
  return `Round ${encounters[battle.mission].shiftRound} · ${closure}${move} Upper passage at 5,1 opens.`;
}

function Forecast({ battle, difficulty }: Readonly<{ battle: Battle; difficulty: Difficulty }>) {
  const incoming = !battle.reinforcementsArrived && encounters[battle.mission].reinforcement;
  const arrival = 5 + difficulty.reinforcementDelay;
  const reopens = battle.mission === 8 && battle.round < 6;
  if (battle.shifted && !incoming && !reopens) return null;
  return (
    <section className="panel shift-notice">
      <h2>Habitat forecast</h2>
      {!battle.shifted && <p>{shiftNotice(battle)}</p>}
      {reopens && <p>Round 6 · Central threshold reopens.</p>}
      {incoming && (
        <p>
          {battle.round >= arrival ? "Delayed until next round" : `Round ${arrival}`} ·{" "}
          {incoming.split("-").join(" ")} at first open entry (10,1 → 10,7 → 9,1).
        </p>
      )}
    </section>
  );
}

function IntentQueue({ battle, difficulty, queue, onLocate }: Omit<Props, "session" | "onChange">) {
  return (
    <section className="panel intent-panel">
      <h2>Enemy order</h2>
      {queue.map(({ intent, name, description }, index) => {
        const enemy = battle.units.find((unit) => unit.id === intent.unitId)!;
        return (
          <button
            type="button"
            key={intent.unitId}
            className={index < difficulty.preview ? "next-intent" : ""}
            onClick={() => onLocate(enemy.position)}
          >
            <strong>
              {index === 0 ? "Next" : index + 1} · {name} ({key(enemy.position)})
            </strong>
            <span>{description}</span>
            {intent.path.length > 0 && <small>Path · {intent.path.map(key).join(" → ")}</small>}
          </button>
        );
      })}
      <p>Blocked plans become Guard.</p>
    </section>
  );
}
