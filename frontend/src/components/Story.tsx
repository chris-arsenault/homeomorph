import { briefing } from "../content/story";
import { campaign } from "../content/campaign";

import { encounters, type Encounter } from "../content/encounters";

import type { Session } from "../game/types";
import "./Story.css";

function stakes({ streets, deadline, enemies }: Encounter) {
  if (!streets)
    return `${enemies.length || "No"} opponents at the start · more as you make progress`;
  const clock = deadline ? `ferry leaves after round ${deadline}` : "no clock";
  return `Street puzzle · ${clock}`;
}

export function Assignment({ session }: Readonly<{ session: Session }>) {
  const { mission } = session;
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
          {stakes(encounter)}
          {" · "}2 AP per person
        </strong>
      </div>
      <div aria-hidden="true" className={`sector sector-${encounter.map}`} />
    </section>
  );
}
