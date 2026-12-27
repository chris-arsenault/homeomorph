import { briefing } from "../content/story";
import { deadline } from "../game/objectives";
import { campaign } from "../content/campaign";

import { encounters } from "../content/encounters";

import type { Session } from "../game/types";
import "./Story.css";

export function Assignment({ session }: Readonly<{ session: Session }>) {
  const { mission, difficulty } = session;
  const last = deadline(mission, difficulty);
  const definition = campaign[mission];
  const encounter = encounters[mission];
  const copy = briefing(mission, session.story);
  const section = definition.act === "Epilogue" ? "Epilogue" : `Act ${definition.act}`;
  return (
    <section className="assignment">
      <div>
        <p className="eyebrow">
          {section} · {mission + 1} / 10 · {definition.location}
        </p>
        <h1>{definition.title}</h1>
        <p className="briefing-text">{copy.brief}</p>
        <p className="task">{copy.instructions}</p>
        <strong className="mission-stakes">
          {encounter.enemies.length ? `${encounter.enemies.length} opponents` : "No combat"}
          {" · "}
          {last ? `${last} rounds` : "No deadline"} · 2 AP per person
        </strong>
      </div>
      <div aria-hidden="true" className={`sector sector-${encounter.map}`} />
    </section>
  );
}
