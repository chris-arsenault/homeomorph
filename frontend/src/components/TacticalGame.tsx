import { useMemo, useState } from "react";
import { Banter } from "./Incidental";
import { markers } from "../game/incidental";
import { account } from "../content/story";
import { isWalk } from "../content/levels";
import { WalkVoice } from "./Story";
import { lastCall } from "../game/radio";
import { campaign } from "../content/campaign";
import { deadline } from "../game/objectives";
import { objectiveSummary, transition } from "../game/actions";
import { key, unitAt } from "../game/board";
import { debrief, dispatch, restart, rewind } from "../game/campaign";
import { freeOrder } from "../game/outlook";
import { forecastIntents } from "../game/intents";
import type { Action, Battle, Command, Point, Session } from "../game/types";
import { ActionPanel } from "./ActionPanel";
import { Board } from "./Board";
import { MissionPanel } from "./MissionPanel";
import "./TacticalGame.css";

interface Props {
  session: Session;
  battle: Battle;
  onChange: (session: Session) => void;
}

function nearbyTask({ battle, difficulty }: Session) {
  if (!battle?.activeId) return;
  return battle.objectives.find(
    ({ position }) =>
      transition(battle, { type: "act", action: "interact", target: position }, difficulty).legal
  );
}

function lastVisit({ battle, story }: Session) {
  if (!battle || !isWalk(battle.mission)) return;
  return battle.objectives.find(
    (task) => account(battle.mission, task.id, story)?.line === battle.log[battle.log.length - 1]
  )?.position;
}

function useOrders({ session, battle, onChange }: Props) {
  const actor = battle.units.find((unit) => unit.id === battle.activeId);
  const [initialTask] = useState(() => nearbyTask(session));
  const [action, setAction] = useState<Action>(() =>
    initialTask ? "interact" : (freeOrder(battle, session.difficulty) ?? "move")
  );
  const [target, setTarget] = useState<Point>(
    initialTask?.position ?? lastVisit(session) ?? actor?.position ?? battle.units[0].position
  );
  function locate(point: Point) {
    setTarget(point);
    const tile = document.getElementById(`tile-${key(point)}`);
    tile?.focus({ preventScroll: true });
    tile?.scrollIntoView({ block: "nearest", inline: "center" });
  }
  const reachable = useMemo(() => {
    if (!battle.activeId || action === "guard") return new Set<string>();
    const points = battle.tiles.flatMap((row, y) => [...row].map((_, x) => ({ x, y })));
    return new Set(
      points
        .filter(
          (point) =>
            transition(battle, { type: "act", action, target: point }, session.difficulty).legal
        )
        .map(key)
    );
  }, [battle, action, session.difficulty]);

  function command(value: Command) {
    const next = dispatch(session, value);
    if (next === session || !next.battle) return;
    onChange(next);
    const task = nearbyTask(next);
    setAction(task ? "interact" : (freeOrder(next.battle, next.difficulty) ?? "move"));
    if (value.type === "select")
      locate(task?.position ?? battle.units.find((u) => u.id === value.unitId)!.position);
    else if (task) setTarget(task.position);
  }

  function pick(point: Point) {
    setTarget(point);
    const unit = unitAt(battle, point);
    if (!actor && unit?.side === "crew") {
      command({ type: "select", unitId: unit.id });
      return;
    }
    if (!actor || action !== "move") return;
    if (unit?.side === "enemy") setAction("strike");
  }

  return { action, target, reachable, command, pick, setTarget, setAction, locate };
}

function Radio({ battle }: Readonly<{ battle: Battle }>) {
  const call = lastCall(battle);
  return call ? (
    <p className="radio-call" aria-live="polite">
      {call}
    </p>
  ) : null;
}

export function TacticalGame(props: Props) {
  const { session, battle, onChange } = props;
  const orders = useOrders(props);
  const queue = useMemo(() => forecastIntents(battle), [battle]);
  const next = queue[0];
  const last = battle.log[battle.log.length - 1] ?? "";
  return (
    <main className="tactical-game">
      <MissionToolbar {...props} />
      <div className="tactical-layout">
        <div className="board-column">
          <span className="pan-hint">Swipe the board sideways to see all objectives</span>
          <Board
            finds={markers(session).map((m) => m.coordinate)}
            battle={battle}
            target={orders.target}
            reachable={orders.reachable}
            action={orders.action}
            onTarget={orders.setTarget}
            onPick={orders.pick}
            intent={next?.intent ?? null}
          />
          <div className="board-key">
            <span>● Crew</span>
            <span>◆ Objective</span>
            {!isWalk(battle.mission) && <span>▬ Cover −1</span>}
            {next && <span className="hostile">■ Enemy · dashed route</span>}
          </div>
          {!isWalk(battle.mission) && (
            <p className="status-message" role="status">
              {battle.activeId && battle.log.length === 1
                ? "Select an action and target, then confirm."
                : last}
            </p>
          )}
          <Radio battle={battle} />
          <Banter session={session} />
          <details className="record">
            <summary>Action record</summary>
            <ol className="action-log">
              {battle.log
                .slice()
                .reverse()
                .map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
            </ol>
          </details>
        </div>
        {battle.outcome === "playing" ? (
          <ActionPanel
            session={session}
            battle={battle}
            action={orders.action}
            target={orders.target}
            onAction={orders.setAction}
            onCommand={orders.command}
          />
        ) : (
          <Outcome target={orders.target} session={session} battle={battle} onChange={onChange} />
        )}
        <MissionPanel
          session={session}
          onChange={onChange}
          battle={battle}
          difficulty={session.difficulty}
          queue={queue}
          onLocate={orders.locate}
        />
      </div>
    </main>
  );
}

function MissionToolbar({ session, battle, onChange }: Props) {
  const [confirmRestart, setConfirmRestart] = useState(false);
  const remaining =
    session.difficulty.rewinds < 0 ? "∞" : String(session.difficulty.rewinds - session.rewindsUsed);
  const lastRound = deadline(battle.mission, session.difficulty);
  const definition = campaign[battle.mission];
  return (
    <>
      <header className="mission-header">
        <div>
          <p className="eyebrow">
            {battle.mission + 1} / 10 · {definition.location} ·{" "}
            {isWalk(battle.mission) ? "Story" : session.difficulty.name}
          </p>
          <h1>{definition.title}</h1>
        </div>
        <strong className="round-badge">
          Round {battle.round}
          {lastRound > 0 && (battle.round === lastRound ? " · Last round" : ` / ${lastRound}`)}
        </strong>
        <button
          type="button"
          disabled={!session.checkpoint || remaining === "0"}
          onClick={() => onChange(rewind(session))}
        >
          Rewind activation · {remaining}
        </button>
        <button type="button" onClick={() => setConfirmRestart(true)}>
          Restart mission
        </button>
      </header>
      {confirmRestart && (
        <section className="confirmation" role="alertdialog" aria-label="Restart mission">
          <p>Restart this mission? Earlier choices and skills stay saved.</p>
          <button type="button" onClick={() => onChange(restart(session))}>
            Restart
          </button>
          <button type="button" onClick={() => setConfirmRestart(false)}>
            Keep playing
          </button>
        </section>
      )}
    </>
  );
}

function Outcome({ session, battle, onChange, target }: Props & { target: Point }) {
  const won = battle.outcome === "won";
  return (
    <section className="outcome panel" role="status">
      <WalkVoice session={session} battle={battle} target={target} />
      <h2>{won ? "Assignment complete" : "Mission interrupted"}</h2>
      <p>{objectiveSummary(battle)}</p>
      <button
        className="primary"
        type="button"
        onClick={() => onChange(won ? debrief(session) : restart(session))}
      >
        {won ? "Continue the story" : "Retry without campaign penalty"}
      </button>
    </section>
  );
}
