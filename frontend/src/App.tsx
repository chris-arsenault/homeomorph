import { Journal } from "./components/Journal";
import { Narrative } from "./components/Narrative";
import { useLayoutEffect, useRef, useState } from "react";
import { Briefing, DifficultyPicker, Ending, Welcome } from "./components/CampaignFlow";
import { Sound } from "./components/Sound";
import { TacticalGame } from "./components/TacticalGame";
import { useCampaign } from "./components/useCampaign";
import { difficulties, newSession } from "./game/campaign";
import { start as startReading } from "./game/progression";
import { isEpisodePaused, releasedMissionCount } from "./game/release";
import type { Difficulty, Session } from "./game/types";
import { exportSession } from "./storage/saves";
import { parseSession } from "./storage/validate";
import "./App.css";

type PendingCampaign = { kind: "new" | "restart" } | { kind: "import"; saved: Session };

function EpisodeEnd() {
  return (
    <main className="episode-end">
      <h1>To be continued</h1>
      <p>Pick up from this save when the next episode is available.</p>
    </main>
  );
}

function Screen({
  session,
  onChange,
}: Readonly<{ session: Session; onChange: (session: Session) => void }>) {
  if (isEpisodePaused(session)) return <EpisodeEnd />;
  if (session.stage === "briefing" && !session.reading)
    return <Briefing session={session} onChange={onChange} />;
  if (["briefing", "debrief", "interlude", "opening", "introduction"].includes(session.stage))
    return <Narrative session={session} onChange={onChange} />;
  if (session.stage === "ending") return <Ending session={session} onChange={onChange} />;
  if (session.battle)
    return (
      <TacticalGame
        key={session.mission}
        session={session}
        battle={session.battle}
        onChange={onChange}
      />
    );
  return (
    <p role="alert">
      This mission snapshot is unavailable. Import a backup or start a new campaign.
    </p>
  );
}

interface ToolProps {
  session: Session | null;
  savedSession: Session | null;
  loading: boolean;
  onImport: (file: File | undefined) => Promise<void>;
  onNew: () => void;
  storageMessage: string;
}

function CampaignTools({
  session,
  savedSession,
  loading,
  onImport,
  onNew,
  storageMessage,
}: ToolProps) {
  const paused = session && isEpisodePaused(session);
  const journalAvailable =
    !paused ||
    (session.mission === releasedMissionCount &&
      (session.stage === "introduction" || session.stage === "briefing") &&
      session.page === 0);
  return (
    <header className="app-bar">
      <span className="wordmark">HOMEOMORPH</span>
      <span className="save-status" role="status">
        {storageMessage}
      </span>
      <Sound session={paused ? null : session} />
      <nav aria-label="Campaign tools">
        {journalAvailable && <Journal session={session} person={null} />}
        {savedSession && (
          <button type="button" onClick={() => exportSession(savedSession)}>
            Export save
          </button>
        )}
        <label className="import-save">
          Import save
          <input
            type="file"
            accept="application/json,.json"
            aria-label="Import save"
            disabled={loading}
            onChange={(event) => {
              void onImport(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        {session && (
          <button type="button" onClick={onNew}>
            New campaign
          </button>
        )}
        <label className="text-size">
          <span>Text size</span>
          <select
            defaultValue="normal"
            aria-label="Text size"
            onChange={(event) => {
              document.documentElement.dataset.textSize = event.target.value;
            }}
          >
            <option value="normal">Normal</option>
            <option value="large">Large</option>
          </select>
        </label>
      </nav>
    </header>
  );
}

function Confirmation({
  campaign,
  hasSave,
  onConfirm,
  onCancel,
}: Readonly<{
  campaign: PendingCampaign;
  hasSave: boolean;
  onConfirm: (difficulty: Difficulty) => void;
  onCancel: () => void;
}>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const [difficulty, setDifficulty] = useState(difficulties[1]);
  useLayoutEffect(() => {
    dialog.current?.showModal();
    cancel.current?.focus();
  }, []);
  const copy =
    campaign.kind === "import"
      ? {
          title: "Import this campaign?",
          description: `Sequence ${campaign.saved.mission + 1} · ${campaign.saved.completed.length} complete. This replaces current local progress.`,
          confirm: "Use imported save",
          cancel: "Cancel import",
        }
      : {
          title: hasSave ? "Replace this campaign?" : "New campaign",
          description: hasSave
            ? "Export a save first if you want to keep it. The new campaign replaces local progress."
            : null,
          confirm: "Start new campaign",
          cancel: hasSave ? "Keep current campaign" : "Cancel",
        };
  function dismiss() {
    dialog.current?.close();
    onCancel();
  }
  function confirm() {
    dialog.current?.close();
    onConfirm(difficulty);
  }
  return (
    <dialog
      className="confirmation app-confirm"
      ref={dialog}
      role={copy.description ? "alertdialog" : "dialog"}
      aria-labelledby="confirmation-title"
      aria-describedby={copy.description ? "confirmation-description" : undefined}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
    >
      <h2 id="confirmation-title">{copy.title}</h2>
      {copy.description && <p id="confirmation-description">{copy.description}</p>}
      {campaign.kind === "new" && <DifficultyPicker value={difficulty} onChange={setDifficulty} />}
      <button type="button" ref={cancel} onClick={dismiss}>
        {copy.cancel}
      </button>
      <button type="button" onClick={confirm}>
        {copy.confirm}
      </button>
    </dialog>
  );
}

function useScreenFocus(session: Session | null) {
  useLayoutEffect(() => {
    const title = document.querySelector("main h1");
    if (title instanceof HTMLElement) {
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }, [session?.stage, session?.mission, session?.page, session?.reading, session?.battle?.outcome]);
}

function App() {
  const { session, setSession, loading, storageMessage, setStorageMessage } = useCampaign();
  const [playing, setPlaying] = useState(false);
  const [pendingCampaign, setPendingCampaign] = useState<PendingCampaign | null>(null);
  const activeSession = playing ? session : null;
  useScreenFocus(activeSession);
  function enterCampaign(next: Session) {
    setSession(next);
    setPlaying(true);
    setPendingCampaign(null);
  }
  async function importFile(file: File | undefined) {
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error("This file is too large to be a Homeomorph save.");
      setPendingCampaign({ kind: "import", saved: parseSession(await file.text()) });
    } catch (error) {
      setStorageMessage(error instanceof Error ? error.message : "Could not import the save.");
    }
  }
  function startNew(difficulty: Difficulty) {
    const [seed] = crypto.getRandomValues(new Uint32Array(1));
    enterCampaign(startReading(newSession(difficulty, seed)));
  }
  function requestNew() {
    setPendingCampaign({ kind: "new" });
  }
  function restart() {
    setPendingCampaign({ kind: "restart" });
  }
  function resume() {
    setPlaying(true);
  }
  function confirmCampaign(difficulty: Difficulty) {
    if (!pendingCampaign) return;
    if (pendingCampaign.kind === "import") enterCampaign(pendingCampaign.saved);
    else startNew(difficulty);
  }
  function cancelConfirmation() {
    setPendingCampaign(null);
  }
  return (
    <>
      <CampaignTools
        session={activeSession}
        savedSession={session}
        loading={loading}
        onImport={importFile}
        onNew={restart}
        storageMessage={storageMessage}
      />
      {pendingCampaign && (
        <Confirmation
          key={pendingCampaign.kind}
          campaign={pendingCampaign}
          hasSave={session !== null}
          onConfirm={confirmCampaign}
          onCancel={cancelConfirmation}
        />
      )}
      {activeSession ? (
        <Screen session={activeSession} onChange={setSession} />
      ) : (
        <Welcome loading={loading} onContinue={session ? resume : null} onStart={requestNew} />
      )}
    </>
  );
}

export { App };
