import { lessons } from "../content/lessons";
import { deadline } from "../game/objectives";
import { campaign } from "../content/campaign";
import { names } from "../content/dossiers";
import { encounters } from "../content/encounters";
import { account } from "../content/testimony";
import { fieldScene } from "../content/scenes";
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
  const voice = task && account(session.mission, task.id, session.flags);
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

export function Conversation({ session }: Readonly<{ session: Session }>) {
  const helped = session.battle?.objectives.some(
    (task) => task.optional && task.progress === task.needed
  );
  const scene = fieldScene(session.mission, session.flags, helped);
  return (
    <section className="conversation" aria-label="Field conversation">
      {scene.map(({ speaker, line }) => (
        <div className="speech" key={line}>
          <Portrait id={speaker} />
          <div>
            <strong>{names[speaker]}</strong>
            <p>{line}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

export function Assignment({ session }: Readonly<{ session: Session }>) {
  const { mission, difficulty } = session;
  const last = deadline(mission, difficulty);
  const definition = campaign[mission];
  const encounter = encounters[mission];
  const section = definition.act === "Epilogue" ? "Epilogue" : `Act ${definition.act}`;
  return (
    <section className="assignment">
      <div>
        <p className="eyebrow">
          {section} · {mission + 1} / 10 · {definition.location}
        </p>
        <h1>{definition.title}</h1>
        <p className="briefing-text">{encounter.briefing}</p>
        <p className="task">{lessons[mission]}</p>
        <strong className="mission-stakes">
          {last
            ? `${encounter.enemies.length} opponents · ${last} rounds`
            : "No combat · No deadline"}{" "}
          · 2 AP per person
        </strong>
      </div>
      <div aria-hidden="true" className={`sector sector-${encounter.map}`} />
    </section>
  );
}
