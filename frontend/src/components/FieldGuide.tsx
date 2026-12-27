import { encounters } from "../content/encounters";
import { activeLock, deadline, isHold, qualifiedCrew, prerequisite } from "../game/objectives";
import type { Battle, Difficulty, Objective } from "../game/types";
import "./FieldGuide.css";

interface Props {
  battle: Battle;
  difficulty: Difficulty;
}

export function OngoingObjective({ battle, difficulty }: Readonly<Props>) {
  if (battle.outcome !== "playing") return null;
  const lock = activeLock(battle);
  if (battle.mission === 6 || battle.mission === 8)
    return (
      <p className="pressure">
        Pressure {battle.pressure}/8 · −1 per point of work.
        {lock && ` +1 at round end. ${lock} to stop it.`}
      </p>
    );
  const mic = battle.objectives.find((o) => isHold(battle, o));
  if (!mic) return null;
  const label = encounters[battle.mission].hold!.label;
  if (mic.progress === mic.needed) return <p>{label} complete. Finish the other objectives.</p>;
  const [speaker] = qualifiedCrew(battle, mic);
  const slack =
    deadline(battle.mission, difficulty) - battle.round + 1 - (mic.needed - mic.progress);
  return (
    <p className={slack <= 0 ? "pressure" : ""}>
      {label} · {speaker ? `${speaker.name} in position.` : "Unattended."} Hold on or beside 3 at
      round end. {slack <= 0 ? "Every remaining round counts." : ""}
    </p>
  );
}

export function ObjectiveNote({ battle, task }: Readonly<{ battle: Battle; task: Objective }>) {
  if (task.progress >= task.needed) return null;
  const first = prerequisite(battle, task);
  if (first) return <small>After {first.name.toLowerCase()}</small>;
  if (isHold(battle, task)) return <small>Automatic · once per round</small>;
  if (task.needed - task.progress < 2) return null;
  const crew = qualifiedCrew(battle, task);
  if (crew.length >= 2) return <small className="together">Pair ready · +2 per action</small>;
  if (crew.length === 1) return <small>Join {crew[0].name} for +2 per action</small>;
  return null;
}
