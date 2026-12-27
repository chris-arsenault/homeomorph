import { useMemo, useState } from "react";
import { markers } from "../game/incidental";
import { isWalk } from "../content/levels";
import { campaign } from "../content/campaign";
import { encounters } from "../content/encounters";
import { debrief, restart, rewind, rewindLimit } from "../game/campaign";
import { forecastIntents } from "../game/intents";
import type { Battle, Point, Session } from "../game/types";
import { ActionPanel, TileActions } from "./ActionPanel";
import { Board } from "./Board";
import { MissionPanel } from "./MissionPanel";
import { MissionStory } from "./MissionStory";
import { useBoardOrders } from "./useBoardOrders";
import { useMissionPresentation } from "./useMissionPresentation";
import "./TacticalGame.css";

interface Props {
  session: Session;
  battle: Battle;
  onChange: (session: Session) => void;
}

function BoardKey({ battle }: Readonly<{ battle: Battle }>) {
  return (
    <div className="board-key">
      <span>● Crew</span>
      <span>◆ Objective</span>
      {isWalk(battle.mission) ? (
        <span className="street-key">× Closed street · violet: open</span>
      ) : (
        <span>▬ Cover −1</span>
      )}
      {battle.incoming.length > 0 && <span className="hostile">▼ Arriving</span>}
      {battle.intents.length > 0 && <span className="hostile">■ Enemy · dashed route</span>}
    </div>
  );
}

export function TacticalGame(props: Props) {
  const { session, battle, onChange } = props;
  const mission = useMissionPresentation(session, onChange);
  const orders = useBoardOrders(session, battle, mission.update);
  const finds = markers(session);
  function locate(point: Point) {
    mission.closeReading();
    orders.locate(point);
  }
  const queue = useMemo(() => forecastIntents(battle), [battle]);
  const next = queue[0];
  function closeContext() {
    orders.setMenuTile(null);
  }
  return (
    <main className="tactical-game">
      <MissionToolbar session={session} battle={battle} onChange={mission.update} />
      <div className="tactical-layout">
        <div className="board-column">
          <span className="pan-hint">Swipe the board sideways to see all objectives</span>
          <Board
            finds={finds.map((find) => find.coordinate)}
            battle={battle}
            orders={orders}
            banter={mission.line ?? null}
            intent={next?.intent ?? null}
          />
          <div className="board-notes">
            <BoardKey battle={battle} />
            <MissionStory
              battle={battle}
              focus={orders.focus}
              reading={mission.reading}
              onClose={mission.closeReading}
            />
          </div>
        </div>
        {battle.outcome === "playing" ? (
          <ActionPanel session={session} battle={battle} orders={orders} />
        ) : (
          <Outcome session={session} battle={battle} onChange={mission.update} />
        )}
        <MissionPanel
          finds={finds}
          onFind={mission.readFind}
          onReadBriefing={mission.readBriefing}
          battle={battle}
          difficulty={session.difficulty}
          queue={queue}
          onLocate={locate}
        />
      </div>
      {orders.menuTile && (
        <TileActions
          battle={battle}
          difficulty={session.difficulty}
          target={orders.menuTile}
          actor={orders.actor}
          onCommand={orders.command}
          onClose={closeContext}
        />
      )}
    </main>
  );
}

function MissionToolbar({ session, battle, onChange }: Props) {
  const [confirmRestart, setConfirmRestart] = useState(false);
  const limit = rewindLimit(session);
  const remaining = limit < 0 ? "∞" : String(limit - session.rewindsUsed);
  const lastRound = encounters[battle.mission].deadline;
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

function Outcome({ session, battle, onChange }: Props) {
  const won = battle.outcome === "won";
  return (
    <section className="outcome panel" role="status">
      <h2>{won ? "Assignment complete" : "Mission interrupted"}</h2>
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
