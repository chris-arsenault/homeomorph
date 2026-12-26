import { WritingPage } from "./Narrative";
import { story, briefing, names, account } from "../content/story";
import { deadline } from "../game/objectives";
import { campaign } from "../content/campaign";

import { encounters } from "../content/encounters";

import { same } from "../game/board";
import type { Battle, Point, Session } from "../game/types";
import { Portrait } from "./Portrait";
import "./Story.css";

export function WalkVoice({
  session,
  battle,
  target,
}: Readonly<{ session: Session; battle: Battle; target: Point }>) {
  const task = battle.objectives.find((o) => o.progress === o.needed && same(target, o.position));
  const voice = task && account(session.mission, task.id, session.story);
  if (!voice) return null;
  return (
    <div className="speech walk-voice" role="status">
      <Portrait id={voice.speaker} />
      <div>
        <strong>{names[voice.speaker]}</strong>
        <p>{voice.line}</p>
      </div>
    </div>
  );
}

export function Assignment({ session }: Readonly<{ session: Session }>) {
  const { mission, difficulty } = session;
  const last = deadline(mission, difficulty);
  const definition = campaign[mission];
  const encounter = encounters[mission];
  const copy = briefing(mission, session.story);
  const extra = story
    .stage(definition.id, "briefing", session.story)
    .flatMap((s) => s.pages)
    .filter((p) => p.layout !== "Mission");
  const section = definition.act === "Epilogue" ? "Epilogue" : `Act ${definition.act}`;
  return (
    <section className="assignment">
      <div>
        <p className="eyebrow">
          {section} · {mission + 1} / 10 · {definition.location}
        </p>
        <h1>{definition.title}</h1>
        {extra.map((page) => (
          <WritingPage key={page.id} page={page} />
        ))}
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
