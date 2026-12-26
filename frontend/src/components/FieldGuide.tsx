import { encounters } from "../content/encounters";
import { enemies } from "../content/enemies";
import { briefing, level } from "../content/story";
import { alive } from "../game/board";
import { forecastIntents } from "../game/intents";
import { activeLock, deadline, isHold, qualifiedCrew, prerequisite } from "../game/objectives";
import type { Battle, Difficulty, Objective } from "../game/types";
import "./FieldGuide.css";

interface Props {
  battle: Battle;
  difficulty: Difficulty;
}

function depot(battle: Battle) {
  if (battle.units.some((u) => u.side === "enemy" && alive(u))) {
    const trigger = encounters[0].enemyArrival!.trigger;
    return level(0, battle.route)
      .event(trigger)
      .find((p) => p.kind === "instruction")?.text;
  }
  if (battle.round > 1)
    return "The upper passage is open at 5,1. Move onto or beside a number, then Interact. Finish all three to leave.";
  if (battle.units.every((u) => u.ready)) return briefing(0, battle.route).instructions;
  return "Choose another ready worker. When everyone has acted the violet crossing will shift. Check the forecast before you cross.";
}

function counter(battle: Battle, next: ReturnType<typeof forecastIntents>[number]) {
  if (next.intent.action === "guard")
    return "Guard reduces the next damaging hit by one. Use this opening to move or work on an objective.";
  const enemy = battle.units.find((u) => u.id === next.intent.unitId)!;
  return enemies.find((e) => e.id === enemy.template)!.counterplay;
}

function advice(battle: Battle, next: ReturnType<typeof forecastIntents>[number] | undefined) {
  if (battle.mission === 0) return depot(battle);
  if (
    battle.units.some((u) => u.side === "crew" && alive(u) && u.conditions.includes("restrained"))
  )
    return "A tether cuts movement to one tile. An adjacent ally can Assist, or anyone can damage the drone to free its target.";
  if (next && battle.mission === 1 && battle.round === 1)
    return "After each worker, one enemy acts. Move the target away or step into the dashed path. Check the preview for Guard before confirming.";
  if (battle.mission === 2 && battle.round === 1) return briefing(2, battle.route).instructions;
  if (next) return counter(battle, next);
  if (battle.mission === 1)
    return "You can leave the officers behind. Move onto or beside each numbered marker and Interact before time runs out.";
  return briefing(battle.mission, battle.route).instructions;
}

export function FieldGuide({ battle }: Readonly<Pick<Props, "battle">>) {
  const [next] = forecastIntents(battle);
  return (
    <div className="field-guide">
      {next && (
        <strong>
          Next · {next.name}
          <br />
          {next.description}
        </strong>
      )}
      <p>{advice(battle, next)}</p>
    </div>
  );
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
