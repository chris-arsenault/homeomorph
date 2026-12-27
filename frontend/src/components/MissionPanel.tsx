import { enemies } from "../content/enemies";
import { complete, findTask } from "../game/objectives";
import { contestGoal } from "../game/planning";
import { ObjectiveNote, PressureClock, StreetGuide } from "./FieldGuide";
import { isWalk } from "../content/levels";
import { key, unitAt } from "../game/board";
import { encounters } from "../content/encounters";
import type { forecastIntents } from "../game/intents";
import { displacement, shiftPoint } from "../game/turns";
import { quietRound } from "../game/waves";
import type { markers } from "../game/incidental";
import type { Battle, Difficulty, Point, Unit } from "../game/types";

interface Props {
  finds: ReturnType<typeof markers>;
  onFind: (find: ReturnType<typeof markers>[number]) => void;
  onReadBriefing: () => void;
  battle: Battle;
  difficulty: Difficulty;
  queue: ReturnType<typeof forecastIntents>;
  onLocate: (point: Point) => void;
}
export function MissionPanel({
  finds,
  onFind,
  onReadBriefing,
  battle,
  difficulty,
  queue,
  onLocate,
}: Props) {
  const encounter = encounters[battle.mission];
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
                <small>Optional</small>
              )}
            </li>
          ))}
        </ul>
        <PressureClock battle={battle} difficulty={difficulty} />
        <button className="read-briefing" type="button" onClick={onReadBriefing}>
          Read briefing
        </button>
      </section>
      {finds.length > 0 && (
        <section className="panel field-finds">
          <h2>Field finds</h2>
          {finds.map((find) => (
            <button type="button" key={find.page.id} onClick={() => onFind(find)}>
              ✧ Inspect at {find.coordinate}
            </button>
          ))}
        </section>
      )}
      <StreetGuide battle={battle} />
      {quietRound(battle) && (
        <section className="panel shift-notice">
          <h2>Patrol warning</h2>
          <p>If no main objective advances by the end of this round, another officer comes.</p>
        </section>
      )}
      {battle.incoming.length > 0 && <Incoming battle={battle} />}
      {encounter.shiftRound > 0 && <Forecast battle={battle} />}
      {queue.length > 0 && (
        <IntentQueue battle={battle} difficulty={difficulty} queue={queue} onLocate={onLocate} />
      )}
      <ControlGuide mission={battle.mission} />
    </aside>
  );
}

function ControlGuide({ mission }: Readonly<{ mission: number }>) {
  return (
    <details className="panel briefing-notes">
      <summary>Controls</summary>
      {isWalk(mission) ? (
        <p>
          Select a completed visit to listen again. Violet streets open and close by the rules
          listed here. Rewind as often as you like.
        </p>
      ) : (
        <>
          <p>
            Interact from the marker or next to it. An opponent on or beside a marker blocks all
            work there. A standing partner gives 2 progress instead of 1, even after acting.
          </p>
          <p>
            Each worker can attack once per activation. Finishing an objective brings the next wave.
            If you clear the board first, the next objective finishes itself and calls that wave.
          </p>
          <p>
            Braced or trapped crew keep an occupied threshold open. At most six opponents stand at
            once. Others wait.
          </p>
        </>
      )}
      <p>
        Click a ready crew member to activate them. Click a tile to move, a nearby marker to
        interact, or an opponent to strike. Right-click, press Shift+F10, or use Tile actions to
        choose another order. Arrow keys inspect and Enter acts. Rewind restores the start of the
        last activation.
      </p>
    </details>
  );
}

function shiftNotice(battle: Battle) {
  const shift = shiftPoint(battle);
  const displaced = displacement(battle);
  const occupant = unitAt(battle, shift);
  const closure =
    occupant && !displaced ? `${occupant.name} keeps ${key(shift)} open.` : `${key(shift)} closes.`;
  const move = displaced && occupant ? ` ${occupant.name} moves to ${key(displaced)}.` : "";
  return `Round ${encounters[battle.mission].shiftRound} · ${closure}${move} Upper passage at ${key(encounters[battle.mission].passage)} opens.`;
}

function Incoming({ battle }: Readonly<{ battle: Battle }>) {
  return (
    <section className="panel shift-notice">
      <h2>On the way</h2>
      {battle.incoming.map(({ id, post, round }) => (
        <p key={id}>
          {round > battle.round ? `Round ${round}` : "Waiting for room"} ·{" "}
          {enemies.find((enemy) => enemy.id === post.role)!.name} at {key(post.position)}
          {post.assignment === "contest" && ` · going for ${goalName(battle, post.goal)}`}
        </p>
      ))}
    </section>
  );
}

function goalName(battle: Battle, goal: string | null) {
  return findTask(battle, goal)?.name.toLowerCase() ?? "an objective";
}

function Forecast({ battle }: Readonly<{ battle: Battle }>) {
  const { returnRound } = encounters[battle.mission];
  const reopens = battle.round < returnRound;
  if (battle.shifted && !reopens) return null;
  return (
    <section className="panel shift-notice">
      <h2>Habitat forecast</h2>
      {!battle.shifted && <p>{shiftNotice(battle)}</p>}
      {reopens && <p>Round {returnRound} · Central threshold reopens.</p>}
    </section>
  );
}

/** What this opponent is here for. Contesters move on when their marker is finished. */
function assignment(battle: Battle, enemy: Unit) {
  const named = findTask(battle, enemy.goal);
  if (enemy.assignment === "flee") return "Getting away";
  if (enemy.assignment === "guard" && named && !complete(named)) return `Guarding · ${named.name}`;
  const target = contestGoal(battle, enemy);
  return target ? `Going for · ${target.name}` : "Hunting the crew";
}

function IntentQueue({
  battle,
  difficulty,
  queue,
  onLocate,
}: Pick<Props, "battle" | "difficulty" | "queue" | "onLocate">) {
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
            <small>{assignment(battle, enemy)}</small>
            <span>{description}</span>
            {intent.path.length > 0 && <small>Path · {intent.path.map(key).join(" → ")}</small>}
          </button>
        );
      })}
      <p>Blocked plans become Guard.</p>
    </section>
  );
}
