import { useState } from "react";
import { exchange, inspect, markers } from "../game/incidental";
import type { Session } from "../game/types";
import { WritingPage } from "./Narrative";

interface Props {
  session: Session;
  onChange: (s: Session) => void;
}
export function Finds({ session, onChange }: Props) {
  const [open, setOpen] = useState<ReturnType<typeof markers>[number]>();
  const items = markers(session);
  if (!items.length && !open) return null;
  return (
    <section className="panel field-finds">
      <h2>Field finds</h2>
      {items.map((m) => (
        <button
          key={m.page.id}
          type="button"
          onClick={() => {
            setOpen(m);
            onChange(inspect(session, m.page.id));
          }}
        >
          ✧ Inspect at {m.coordinate}
        </button>
      ))}
      {open && (
        <article aria-live="polite">
          <h3>{open.page.game.title}</h3>
          <WritingPage page={open.page} />
          <small>Saved in Journal · Finds</small>
          <button type="button" onClick={() => setOpen(undefined)}>
            Close
          </button>
        </article>
      )}
    </section>
  );
}
export function Banter({ session }: Readonly<{ session: Session }>) {
  const page = exchange(session);
  if (!page) return null;
  return (
    <details open className="crew-talk">
      <summary>Crew channel</summary>
      <div aria-live="polite">
        <WritingPage page={page} />
      </div>
    </details>
  );
}
