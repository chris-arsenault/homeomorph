import type { Page, Passage, Route, Screen } from "@yarnomancy/campaign";
import { campaign } from "../content/campaign";
import { names, story } from "../content/story";
import { advance, choices, current, screens } from "../game/progression";
import type { Session } from "../game/types";
import { Comic } from "./Comic";
import { Portrait } from "./Portrait";

type Block = { kind: "part"; part: Passage } | { kind: "options"; items: Passage[] };

function partBlocks(parts: readonly Passage[]): Block[] {
  const blocks: Block[] = [];
  for (const part of parts) {
    if (part.kind !== "option") {
      blocks.push({ kind: "part", part });
      continue;
    }
    const last = blocks[blocks.length - 1];
    if (last?.kind === "options") last.items.push(part);
    else blocks.push({ kind: "options", items: [part] });
  }
  return blocks;
}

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
        {part.caption && <figcaption>{part.caption}</figcaption>}
      </figure>
    );
  return <p className={part.kind === "aftermath" ? "briefing-text" : ""}>{part.text}</p>;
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

export function WritingPage({ page }: Readonly<{ page: Page }>) {
  if (page.layout === "Comic") return <Comic comic={page} />;
  return (
    <section className={page.layout === "Dialogue" ? "conversation" : "story-page"}>
      <PageMeta page={page} />
      {page.parts
        .filter((p) => p.kind !== "option")
        .map((p) => (
          <Writing key={p.id} part={p} />
        ))}
    </section>
  );
}

interface Props {
  session: Session;
  onChange: (s: Session) => void;
}

function StoryPage({ page, session, onChange }: Props & Readonly<{ page: Page }>) {
  if (page.layout === "Comic") return <Comic comic={page} />;
  const canChoose = choices(session).length > 0;
  const blocks = partBlocks(page.parts).filter((block) => canChoose || block.kind === "part");
  return (
    <section className={page.layout === "Dialogue" ? "conversation" : "story-page"}>
      <PageMeta page={page} />
      {blocks.map((block) =>
        block.kind === "part" ? (
          <Writing key={block.part.id} part={block.part} />
        ) : (
          <div key={block.items[0].id} className="story-choices">
            {block.items.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => onChange(advance(session, p.sets ?? ""))}
              >
                <strong>{p.text}</strong>
                {p.caption && <span>{p.caption}</span>}
              </button>
            ))}
          </div>
        )
      )}
    </section>
  );
}

function Controls({ session, onChange }: Props) {
  if (choices(session).length) return null;
  const next = session.stage === "interlude" && session.page === screens(session).length - 1;
  return (
    <button className="primary" type="button" onClick={() => onChange(advance(session))}>
      {next ? "Continue to " + campaign[session.mission].title : "Continue"}{" "}
      <span aria-hidden="true">→</span>
    </button>
  );
}

function openingTitle(route: Route) {
  const heading = story.opening(route)[0]?.pages[0]?.parts.find((p) => p.kind === "heading")?.text;
  return heading || "Homeomorph";
}

function header(session: Session, screen: Screen) {
  const comic = session.stage === "interlude" && screen.pages.find((p) => p.layout === "Comic");
  if (comic) {
    return {
      label: "Interlude " + session.mission + " · " + comic.game.location,
      title: comic.game.title || campaign[session.mission].title,
      comic: true,
    };
  }
  const titled = screen.pages.find((p) => p.game.title)?.game.title;
  if (session.stage === "opening")
    return { label: "Crew Seven", title: titled || openingTitle(session.story), comic: false };
  if (session.stage === "ending") {
    return {
      label: campaign[9].title + " · campaign complete",
      title: titled || campaign[9].title,
      comic: false,
    };
  }
  return { label: "Crew Seven", title: titled || campaign[session.mission].title, comic: false };
}

export function Narrative({ session, onChange }: Props) {
  const screen = current(session);
  const { label, title, comic } = header(session, screen);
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
  const render = (page: Page) => (
    <StoryPage key={page.id} page={page} session={session} onChange={onChange} />
  );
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
