import type { Page } from "@yarnomancy/campaign";
import { useLayoutEffect, useRef } from "react";
import { isWalk } from "../content/levels";
import { briefing, level } from "../content/story";
import { objectiveSummary } from "../game/actions";
import { same } from "../game/board";
import { isRadio, logText, radioParts } from "../game/radio";
import type { Battle, LogEntry, Point } from "../game/types";
import { WritingPage, WritingParts } from "./Narrative";

export type MissionReading = { kind: "briefing" } | { kind: "find"; page: Page };

function RadioMessage({ battle, line }: Readonly<{ battle: Battle; line: LogEntry }>) {
  return typeof line === "string" ? (
    <p>{logText(battle, line)}</p>
  ) : (
    <WritingParts parts={radioParts(battle, line)} />
  );
}

function StoryReading({ battle, reading }: Readonly<{ battle: Battle; reading: MissionReading }>) {
  if (reading.kind === "find") return <WritingPage page={reading.page} />;
  const copy = briefing(battle.mission, battle.route);
  return (
    <>
      {copy.brief && <p>{copy.brief}</p>}
      {copy.instructions && <p className="writing-instruction">{copy.instructions}</p>}
    </>
  );
}

function visitParts(battle: Battle, focus: Point) {
  if (!isWalk(battle.mission)) return [];
  const visit = battle.objectives.find(
    (task) => task.progress === task.needed && same(task.position, focus)
  );
  return visit ? level(battle.mission, battle.route).event(visit.id) : [];
}

function currentStory(battle: Battle, focus: Point) {
  const [latest, ...earlier] = battle.log.filter(isRadio).reverse();
  const parts = visitParts(battle, focus);
  const outcome = battle.outcome !== "playing" ? objectiveSummary(battle) : null;
  if (!latest && !parts.length && !outcome) return null;
  return (
    <>
      <div aria-live="polite">
        {parts.length > 0 && (
          <div className="walk-voice">
            <WritingParts parts={parts} />
          </div>
        )}
        {latest && <RadioMessage battle={battle} line={latest} />}
        {outcome && <p>{outcome}</p>}
      </div>
      {earlier.length > 0 && (
        <details>
          <summary>Earlier messages</summary>
          {earlier.map((line, index) => (
            <RadioMessage key={index} battle={battle} line={line} />
          ))}
        </details>
      )}
    </>
  );
}

export function MissionStory({
  battle,
  focus,
  reading,
  onClose,
}: Readonly<{
  battle: Battle;
  focus: Point;
  reading: MissionReading | null;
  onClose: () => void;
}>) {
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (!reading) return;
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: "nearest" });
  }, [reading]);

  const content = reading ? (
    <StoryReading battle={battle} reading={reading} />
  ) : (
    currentStory(battle, focus)
  );
  if (!content) return null;
  let heading = "Mission story";
  if (reading) heading = reading.kind === "find" ? reading.page.game.title : "Briefing";
  return (
    <section className="mission-story" aria-labelledby="mission-story-heading">
      <header>
        <h2 id="mission-story-heading" ref={title} tabIndex={-1}>
          {heading}
        </h2>
        {reading && (
          <button type="button" onClick={onClose}>
            Close
          </button>
        )}
      </header>
      {content}
    </section>
  );
}
