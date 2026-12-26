import type { Page } from "@yarnomancy/campaign";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { campaign } from "../content/campaign";
import { WritingPage } from "./Narrative";
import {
  after,
  dossiers,
  journalPages,
  level,
  names,
  story,
  type DossierEntry,
} from "../content/story";
import type { Session } from "../game/types";
import { releasedMissionCount } from "../game/release";
import { Comic } from "./Comic";
import { Portrait } from "./Portrait";
import "./Journal.css";

type Book = ReturnType<typeof journal>;
type Section = keyof Book;
type Reader = Readonly<{ book: Book; section: Section; index: number }>;

function takePart(parts: Page["parts"], match: (part: Page["parts"][number]) => boolean) {
  return parts[0] && match(parts[0]) ? parts.shift() : undefined;
}

function splitDossier(entry: DossierEntry) {
  const parts = [...entry.page.parts];
  const image = takePart(parts, (p) => p.kind === "image");
  const role = takePart(parts, (p) => p.kind === "paragraph")?.text;
  const quote = takePart(parts, (p) => p.kind === "paragraph" && /^[“"]/.test(p.text ?? ""))?.text;
  return {
    ...entry,
    art: image?.art,
    alt: image?.alt ?? "",
    role,
    quote,
    body: { ...entry.page, parts },
  };
}

function splitLore(page: Page) {
  const hasCategory = page.parts[0]?.kind === "paragraph" && page.parts.length > 1;
  return {
    title: page.game.title,
    location: page.game.location,
    category: hasCategory ? page.parts[0].text : undefined,
    body: hasCategory ? { ...page, parts: page.parts.slice(1) } : page,
    latest: after(page),
  };
}

function journal(session: Session | null) {
  const through = session?.completed.length ?? 0;
  const flags = session?.story ?? [];
  const found = session?.found ?? [];
  const foundIds = new Set(found);
  const all = journalPages(through, flags, found);
  const ordered = all.filter((p) => !foundIds.has(p.id));
  const people = dossiers(ordered, through, flags).map(splitDossier);
  const places = ordered.filter((p) => p.layout === "Lore").map(splitLore);
  const pages = Array.from({ length: Math.min(through, releasedMissionCount - 1) }, (_, i) => {
    const page = i + 1;
    return level(i, flags)
      .interlude.flatMap((s) => s.pages)
      .filter((p) => p.layout === "Comic")
      .map((comic) => ({
        title: comic.game.title,
        location: comic.game.location,
        page,
        latest: page,
        comic,
      }));
  }).flat();
  const Finds = all
    .filter((p) => foundIds.has(p.id))
    .map((page) => ({ page, title: page.game.title, latest: -1 }));
  return { Finds, Dossiers: people, Encyclopedia: places, Comics: pages };
}

function Profile({ person }: Readonly<{ person: Book["Dossiers"][number] }>) {
  return (
    <>
      <div className="journal-profile">
        {person.art ? (
          <img className="portrait" src={story.assets[person.art]} alt={person.alt} />
        ) : (
          <Portrait id={person.id} />
        )}
        <div>
          {person.role && <p className="eyebrow">{person.role}</p>}
          <h3>{person.title}</h3>
          {person.quote && <blockquote>{person.quote}</blockquote>}
        </div>
      </div>
      <WritingPage page={person.body} />
      {person.notes.map((note) => (
        <section key={note.id} className="journal-note">
          <WritingPage page={note} />
        </section>
      ))}
      {person.epilogue && (
        <section className="journal-note">
          <h4>After {campaign[9].title}</h4>
          <p>“{person.epilogue}”</p>
        </section>
      )}
    </>
  );
}

function Entry({ book, section, index }: Reader) {
  if (section === "Dossiers") return <Profile person={book.Dossiers[index]} />;
  if (section === "Comics") {
    const { page, title, location, comic } = book.Comics[index];
    return (
      <>
        <p className="eyebrow">
          0{page} · {location}
        </p>
        <h3>{title}</h3>
        <Comic comic={comic} />
      </>
    );
  }
  if (section === "Finds") {
    const entry = book.Finds[index];
    return (
      <>
        <h3>{entry.title}</h3>
        <WritingPage page={entry.page} />
      </>
    );
  }
  const entry = book.Encyclopedia[index];
  return (
    <>
      {entry.location && (
        <div className={`journal-view sector sector-${entry.location}`} aria-hidden="true" />
      )}
      {entry.category && <p className="eyebrow">{entry.category}</p>}
      <h3>{entry.title}</h3>
      <WritingPage page={entry.body} />
    </>
  );
}

function Index({
  book,
  section,
  index,
  select,
  through,
}: Reader & { select: (value: number) => void; through: number }) {
  const entries = book[section];
  return (
    <>
      <select
        aria-label={`Choose from ${section}`}
        className="journal-select"
        value={index}
        onChange={(event) => select(Number(event.target.value))}
      >
        {entries.map((entry, i) => (
          <option key={entry.title} value={i}>
            {entry.title}
            {through > 0 && entry.latest === through ? " · Updated" : ""}
          </option>
        ))}
      </select>
      <div className="journal-index" aria-label={section} role="group">
        {entries.map((entry, i) => (
          <button
            key={entry.title}
            type="button"
            aria-pressed={i === index}
            onClick={() => select(i)}
          >
            {section === "Dossiers" ? (
              <Portrait id={book.Dossiers[i].id} />
            ) : (
              <span>{String(i + 1).padStart(2, "0")}</span>
            )}
            <span>
              {entry.title}
              {through > 0 && entry.latest === through && <small>Updated</small>}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

interface JournalProps {
  session: Session | null;
  person: string | null;
}

function JournalDialog({
  session,
  person,
  onDismiss,
}: Readonly<JournalProps & { onDismiss: () => void }>) {
  const ref = useRef<HTMLDialogElement>(null);
  const [section, setSection] = useState<Section>(session ? "Dossiers" : "Encyclopedia");
  const book = journal(session);
  const [index, select] = useState(() =>
    Math.max(
      0,
      book.Dossiers.findIndex((entry) => entry.id === person)
    )
  );
  useLayoutEffect(() => {
    ref.current?.showModal();
  }, []);
  function choose(s: Section) {
    setSection(s);
    select(s === "Comics" ? book.Comics.length - 1 : 0);
  }
  const sections: Section[] = ["Dossiers", "Encyclopedia", "Comics", "Finds"];
  return (
    <dialog className="journal" ref={ref} onClose={onDismiss} aria-labelledby="journal-heading">
      <header>
        <h2 id="journal-heading">Field journal</h2>
        <button type="button" onClick={() => ref.current?.close()}>
          Close <span aria-hidden="true">×</span>
        </button>
      </header>
      <div className="journal-tabs" role="group" aria-label="Journal sections">
        {sections.map((s) => (
          <button key={s} type="button" aria-pressed={s === section} onClick={() => choose(s)}>
            {s} <span>{book[s].length}</span>
          </button>
        ))}
      </div>
      {book[section].length === 0 ? (
        <p className="journal-empty">
          {section === "Finds"
            ? "Inspect a ✧ on the map from Field finds to keep it here."
            : "After each assignment, a comic leads into the next. You can reread those pages here."}
        </p>
      ) : (
        <div className="journal-body">
          <Index
            key={section}
            book={book}
            section={section}
            index={index}
            select={select}
            through={session?.completed.length ?? 0}
          />
          <article
            key={section + index}
            className="journal-entry"
            aria-label={book[section][index].title}
          >
            <Entry book={book} section={section} index={index} />
          </article>
        </div>
      )}
    </dialog>
  );
}

export function Journal({ session, person }: Readonly<JournalProps>) {
  const [open, setOpen] = useState(false);
  function dismiss() {
    setOpen(false);
  }
  return (
    <>
      <button
        type="button"
        className={person ? "open-dossier" : "journal-button"}
        aria-label={person ? `Dossier for ${names[person]}` : "Journal"}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {person ? (
          <>
            <Portrait id={person} />
            <span className="dossier-label">Dossier</span>
          </>
        ) : (
          <>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              stroke="currentColor"
              fill="none"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14" />
            </svg>
            Journal
          </>
        )}
      </button>
      {open &&
        createPortal(
          <JournalDialog session={session} person={person} onDismiss={dismiss} />,
          document.body
        )}
    </>
  );
}
