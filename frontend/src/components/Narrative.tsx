import type { Page, Passage } from "@yarnomancy/campaign";
import { campaign } from "../content/campaign";
import { names, story } from "../content/story";
import { advance, choices, current, screens } from "../game/progression";
import type { Session } from "../game/types";
import { Comic } from "./Comic";
import { Portrait } from "./Portrait";

function Writing({ part }: Readonly<{ part: Passage }>) {
  if (part.kind === "line")
    return (
      <div className="speech">
        <Portrait id={part.speaker!} />
        <div>
          <strong>{names[part.speaker!]}</strong>
          {part.direction && <em>{part.direction}</em>}
          <p>{part.text}</p>
        </div>
      </div>
    );
  if (part.kind === "heading") return <h2>{part.text}</h2>;
  if (part.kind === "image")
    return (
      <figure>
        <img className="story-art" src={story.assets[part.art!]} alt={part.alt || ""} />
        <figcaption>{part.caption}</figcaption>
      </figure>
    );
  if (part.kind === "option") return null;
  return <p className={part.kind === "aftermath" ? "briefing-text" : ""}>{part.text}</p>;
}
export function WritingPage({ page }: Readonly<{ page: Page }>) {
  if (page.layout === "Comic") return <Comic comic={page} />;
  return (
    <section className={page.layout === "Dialogue" ? "conversation" : "story-page"}>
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
      {page.parts.map((p) => (
        <Writing key={p.id} part={p} />
      ))}
    </section>
  );
}
interface Props {
  session: Session;
  onChange: (s: Session) => void;
}
function Controls({ session, onChange }: Props) {
  const options = choices(session);
  if (options.length)
    return (
      <div className="story-choices">
        {options.map((p) => (
          <button type="button" key={p.id} onClick={() => onChange(advance(session, p.sets))}>
            <strong>{p.text}</strong>
            <span>{p.caption}</span>
          </button>
        ))}
      </div>
    );
  const next = session.stage === "interlude" && session.page === screens(session).length - 1;
  return (
    <button className="primary" type="button" onClick={() => onChange(advance(session))}>
      {next ? "Continue to " + campaign[session.mission].title : "Continue"}{" "}
      <span aria-hidden="true">→</span>
    </button>
  );
}
export function Narrative({ session, onChange }: Props) {
  const screen = current(session);
  const comic = screen.pages.find((p) => p.layout === "Comic");
  const title = comic?.game.title || campaign[session.mission].title;
  const label = comic ? "Interlude " + session.mission + " · " + comic.game.location : "Crew Seven";
  return (
    <main className={comic ? "interlude" : "campaign-flow debrief"}>
      <header>
        <p className="eyebrow">{label}</p>
        <h1>{title}</h1>
      </header>
      <ScreenBody session={session} onChange={onChange} />
    </main>
  );
}

function ScreenBody({ session, onChange }: Props) {
  const pages = current(session).pages;
  const decision = pages.findIndex((p) => p.layout === "Choice");
  const controls = <Controls session={session} onChange={onChange} />;
  const render = (page: Page, i: number) => <WritingPage key={i} page={page} />;
  if (decision < 1 || session.stage !== "debrief")
    return (
      <>
        {pages.map(render)}
        {controls}
      </>
    );
  return (
    <div className="report">
      <div>{pages.slice(0, decision).map(render)}</div>
      <div>
        {pages.slice(decision).map(render)}
        {controls}
      </div>
    </div>
  );
}
