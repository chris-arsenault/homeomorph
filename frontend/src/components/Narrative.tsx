import type { Page, Passage } from "@yarnomancy/campaign";
import type { PropsWithChildren, ReactNode } from "react";
import { campaign } from "../content/campaign";
import { encounters } from "../content/encounters";
import { names, story } from "../content/story";
import { advance, choices, readPrevious } from "../game/progression";
import { reading, type ReadingStep } from "../game/reading";
import { isEpisodePaused } from "../game/release";
import type { Session } from "../game/types";
import { Comic } from "./Comic";
import { Portrait } from "./Portrait";
import { StoryArt } from "./StoryArt";
import "./Narrative.css";

type DialogueSide = "left" | "right";

function dialogueSides(parts: readonly Passage[]) {
  const sides = new Map<string, DialogueSide>();
  let lastSpeaker: string | null = null;
  let side: DialogueSide = "right";
  for (const part of parts) {
    if (part.kind !== "line") continue;
    const speaker = part.speaker ?? "";
    if (speaker !== lastSpeaker) side = side === "left" ? "right" : "left";
    lastSpeaker = speaker;
    sides.set(part.id, side);
  }
  return sides;
}

function Writing({ part, side }: Readonly<{ part: Passage; side: DialogueSide }>) {
  if (part.kind === "line")
    return (
      <div className="speech" data-side={side}>
        <div className="speech-portrait">
          <Portrait id={part.speaker ?? ""} />
        </div>
        <div className="speech-copy">
          <strong>{names[part.speaker ?? ""]}</strong>
          {part.direction && <em>{part.direction}</em>}
          <p>{part.text}</p>
        </div>
      </div>
    );
  if (part.kind === "heading") return <h2>{part.text}</h2>;
  if (part.kind === "image")
    return (
      <figure>
        <StoryArt className="story-art" part={part} />
        {part.caption && <figcaption>{part.caption}</figcaption>}
      </figure>
    );
  return <p className={`writing-${part.kind}`}>{part.text}</p>;
}

function PageMeta({ page }: Readonly<{ page: Page }>) {
  return (
    <>
      {Object.entries(page.fields).map(([field, value]) => (
        <p key={field}>
          <strong>{field}</strong> {value}
        </p>
      ))}
      {page.audio && (
        <audio controls src={story.assets[page.audio]}>
          <track kind="captions" />
        </audio>
      )}
    </>
  );
}

type OptionControl = (part: Passage) => ReactNode;

function renderParts(
  parts: readonly Passage[],
  dialogue: readonly Passage[],
  option: OptionControl | null
) {
  const sides = dialogueSides(dialogue);
  return parts.map((part) =>
    part.kind === "option" ? (
      option?.(part)
    ) : (
      <Writing key={part.id} part={part} side={sides.get(part.id) ?? "left"} />
    )
  );
}

export function WritingParts({ parts }: Readonly<{ parts: readonly Passage[] }>) {
  return <>{renderParts(parts, parts, null)}</>;
}

function PageContent({
  page,
  option,
  heading,
  dialogue,
}: Readonly<{
  page: Page;
  option: OptionControl | null;
  heading: Passage | null;
  dialogue: readonly Passage[];
}>) {
  if (page.layout === "Comic") return <Comic comic={page} />;
  return (
    <section className={page.layout === "Dialogue" ? "conversation" : "story-page"}>
      <PageMeta page={page} />
      {renderParts(
        page.parts.filter((part) => part.id !== heading?.id),
        dialogue,
        option
      )}
    </section>
  );
}

export function WritingPage({ page }: Readonly<{ page: Page }>) {
  return <PageContent page={page} option={null} heading={null} dialogue={page.parts} />;
}

interface Props {
  session: Session;
  onChange: (s: Session) => void;
}

function choiceControl({ session, onChange }: Props, options: readonly Passage[]): OptionControl {
  return function renderOption(part) {
    if (!options.includes(part)) {
      return part.sets && session.story.includes(part.sets) ? (
        <p className="reading-decision" key={part.id}>
          <strong>{part.text}</strong>
        </p>
      ) : null;
    }
    return (
      <button
        className="reading-option"
        key={part.id}
        type="button"
        onClick={() => onChange(advance(session, part.sets ?? ""))}
      >
        <strong>{part.text}</strong>
        {part.caption && <span>{part.caption}</span>}
      </button>
    );
  };
}

function continueLabel(session: Session, last: boolean) {
  if (!last) return "Continue";
  if (session.stage === "briefing") return "Prepare for the assignment";
  if (session.stage === "interlude")
    return isEpisodePaused({ ...session, stage: "briefing" })
      ? "End episode"
      : "Continue to " + campaign[session.mission].title;
  return "Continue";
}

function ReadingControls({
  session,
  onChange,
  index,
  count,
  waiting,
}: Props &
  Readonly<{
    index: number;
    count: number;
    waiting: boolean;
  }>) {
  const last = index === count - 1;
  const next = !waiting && !(session.stage === "ending" && last);
  if (!next && index === 0 && count === 1) return null;
  return (
    <nav className="reader-controls" aria-label="Story navigation">
      <div>
        {index > 0 && (
          <button type="button" onClick={() => onChange(readPrevious(session))}>
            Back
          </button>
        )}
        {count > 1 && (
          <span aria-label={`Page ${index + 1} of ${count}`}>
            {index + 1} / {count}
          </span>
        )}
        {next && (
          <button className="primary" type="button" onClick={() => onChange(advance(session))}>
            {continueLabel(session, last)}
          </button>
        )}
      </div>
    </nav>
  );
}

function heading(session: Session, step: ReadingStep) {
  const levelIndex = session.mission - Number(session.stage === "interlude");
  const chapter = session.stage === "opening" ? "Homeomorph" : campaign[levelIndex].title;
  const lead = step.screen.pages[0];
  const heading = lead.parts[0]?.kind === "heading" ? lead.parts[0] : null;
  return {
    chapter,
    title: heading?.text || lead.game.title || chapter,
    heading,
    map: encounters[levelIndex].map,
  };
}

export function Narrative({ session, onChange, children }: Readonly<PropsWithChildren<Props>>) {
  const position = reading(session);
  if (!position) return null;
  const { step, index, steps } = position;
  const options = choices(session, step);
  const { chapter, title, heading: titlePart, map } = heading(session, step);
  const { pages } = step.screen;
  const stagePages = steps.flatMap(({ screen }) => screen.pages);
  const comic = pages.some((page) => page.layout === "Comic");
  const artOnly = comic && pages.length === 1;
  return (
    <div className="reader-stage">
      <div className={`reader-setting sector sector-${map}`} aria-hidden="true" />
      <main className={comic ? "campaign-reader illustrated-reader" : "campaign-reader"}>
        <header>
          {title !== chapter && <p className="eyebrow">{chapter}</p>}
          <h1>{title}</h1>
        </header>
        <div className={artOnly ? "reader-page comic-only" : "reader-page"} key={step.id}>
          {pages.map((page, i) => (
            <PageContent
              key={page.id + "/" + (page.parts[0]?.id ?? "")}
              page={page}
              option={choiceControl({ session, onChange }, options)}
              heading={i === 0 ? titlePart : null}
              dialogue={stagePages
                .filter((entry) => entry.id === page.id)
                .flatMap((entry) => entry.parts)}
            />
          ))}
        </div>
        {children}
        <ReadingControls
          session={session}
          onChange={onChange}
          index={index}
          count={steps.length}
          waiting={options.length > 0}
        />
      </main>
    </div>
  );
}
