import { campaign } from "../content/campaign";
import { comicPage, type Caption } from "../content/comics";
import { continueStory } from "../game/campaign";
import type { Session } from "../game/types";
import "./Comic.css";

import page1 from "../assets/comics/1.webp?inline";
import page2 from "../assets/comics/2.webp?inline";
import page3 from "../assets/comics/3.webp?inline";
import page4 from "../assets/comics/4.webp?inline";
import page5 from "../assets/comics/5.webp?inline";
import page6 from "../assets/comics/6.webp?inline";
import page7 from "../assets/comics/7.webp?inline";
import page8 from "../assets/comics/8.webp?inline";
import page9 from "../assets/comics/9.webp?inline";

const sheets = [page1, page2, page3, page4, page5, page6, page7, page8, page9];

interface PageProps {
  page: number;
  flags: readonly string[];
}

function Lettering({ caption }: Readonly<{ caption: Caption }>) {
  if (typeof caption === "string") return <em>{caption}</em>;
  return (
    <>
      <b>{caption.speaker}</b> “{caption.line}”
    </>
  );
}

export function Comic({ page, flags }: Readonly<PageProps>) {
  const comic = comicPage(page, flags);
  const sheet = sheets[page - 1];
  return (
    <article className="comic-page" aria-label={comic.title}>
      {comic.panels.map(([description, caption], index) => (
        <figure key={description}>
          <div className="comic-frame">
            <img src={sheet} alt={description} />
          </div>
          <figcaption>
            <span aria-hidden="true">{index + 1}</span>
            <Lettering caption={caption} />
          </figcaption>
        </figure>
      ))}
    </article>
  );
}

export function Interlude({
  session,
  onChange,
}: Readonly<{ session: Session; onChange: (next: Session) => void }>) {
  const page = session.mission;
  const comic = comicPage(page, session.flags);
  return (
    <main className="interlude">
      <header>
        <div>
          <p className="eyebrow">
            Interlude 0{page} / 09 · {comic.location}
          </p>
          <h1>{comic.title}</h1>
        </div>
      </header>
      <Comic page={page} flags={session.flags} />
      <button type="button" className="primary" onClick={() => onChange(continueStory(session))}>
        Continue to {campaign[page].title} <span aria-hidden="true">→</span>
      </button>
    </main>
  );
}
