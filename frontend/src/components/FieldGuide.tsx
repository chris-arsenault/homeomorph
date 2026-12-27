import { encounters } from "../content/encounters";
import { openInRound } from "../content/streets";
import { alive, key } from "../game/board";
import {
  complete,
  contesting,
  isHold,
  prerequisite,
  qualifiedCrew,
  targetsOf,
  vulnerable,
} from "../game/objectives";
import { gathered } from "../game/streets";
import type { Battle, Difficulty, Objective } from "../game/types";
import "./FieldGuide.css";

/** The clock runs only while somebody on the board is driving it. */
export function PressureClock({
  battle,
  difficulty,
}: Readonly<{ battle: Battle; difficulty: Difficulty }>) {
  const drivers = battle.units.filter(
    (unit) => unit.side === "enemy" && alive(unit) && unit.template === "lock-engineer"
  );
  if (battle.outcome !== "playing" || (!drivers.length && !battle.pressure)) return null;
  const working = drivers.filter((unit) => !unit.conditions.includes("jammed")).length;
  return (
    <p className="pressure">
      Pressure {battle.pressure}/{difficulty.pressureLimit} ·{" "}
      {working ? `+${working} a round. Stop the engineers to stop it.` : "Nobody is driving it."}
    </p>
  );
}

function kindNote(battle: Battle, task: Objective) {
  switch (task.kind) {
    case "defeat": {
      const standing = targetsOf(battle, task).filter(alive);
      return standing.length
        ? "Defeat " + standing.map((unit) => `${unit.name} (${key(unit.position)})`).join(", ")
        : "Target on the way";
    }
    case "hold":
      return "End rounds here with no opponent on or beside the marker";
    case "protect":
      return "Keep opponents from standing beside it at their turn";
    case "escort":
      return task.progress
        ? "Two tiles a round. Clear the line ahead"
        : "Interact to launch, then clear the line";
    default:
      return null;
  }
}

function pairNote(battle: Battle, task: Objective) {
  if (task.kind !== "breach" || task.needed - task.progress < 2) return null;
  const crew = qualifiedCrew(battle, task);
  if (crew.length >= 2) return "Pair ready · +2 per action";
  return crew.length === 1 ? `Join ${crew[0].name} for +2 per action` : null;
}

function blockerOf(battle: Battle, task: Objective) {
  return ["breach", "hold", "escort"].includes(task.kind) ? contesting(battle, task)[0] : undefined;
}

function OpenNote({ battle, task }: Readonly<{ battle: Battle; task: Objective }>) {
  const blocker = blockerOf(battle, task);
  const note = kindNote(battle, task);
  const pair = pairNote(battle, task);
  const speaker = isHold(task) && !blocker ? qualifiedCrew(battle, task)[0] : undefined;
  return (
    <>
      {blocker && <small className="contested">Blocked by {blocker.name}</small>}
      {note && <small>{note}</small>}
      {speaker && <small className="together">{speaker.name} is holding</small>}
      {pair && <small className="together">{pair}</small>}
    </>
  );
}

export function ObjectiveNote({ battle, task }: Readonly<{ battle: Battle; task: Objective }>) {
  if (task.failed) return <small>Lost</small>;
  const first = !complete(task) && prerequisite(battle, task);
  if (first) return <small>After {first.name.toLowerCase()}</small>;
  return (
    <>
      {!complete(task) && <OpenNote battle={battle} task={task} />}
      {vulnerable(battle, task) && <small>Integrity {task.integrity}</small>}
    </>
  );
}

function streetNote(battle: Battle, index: number) {
  const street = encounters[battle.mission].streets!.streets[index];
  if (street.kind === "plate")
    return `${key(street.gate)} opens from ${street.plates.map(key).join(" or ")}`;
  const { deadline } = encounters[battle.mission];
  const rounds = Array.from({ length: deadline }, (_, i) => i + 1);
  const open = rounds.filter((round) => openInRound(street, round));
  return `${key(street.gate)} open in round ${open.join(", ")}`;
}

/** Printed timetable, plate links and who has reached the meeting place. */
export function StreetGuide({ battle }: Readonly<{ battle: Battle }>) {
  const { streets, deadline } = encounters[battle.mission];
  if (!streets) return null;
  const leading = battle.units.filter((unit) => unit.leading);
  return (
    <section className="panel shift-notice">
      <h2>{deadline ? "Crossings" : "Streets"}</h2>
      <ul className="streets">
        {streets.streets.map((street, index) => (
          <li key={key(street.gate)}>{streetNote(battle, index)}</li>
        ))}
      </ul>
      <p>
        {streets.meetingName}: {gathered(battle).length}/{battle.units.length}
      </p>
      {leading.length > 0 && (
        <p>Leading a family: {leading.map((unit) => unit.name).join(", ")}. Slower on foot.</p>
      )}
    </section>
  );
}
