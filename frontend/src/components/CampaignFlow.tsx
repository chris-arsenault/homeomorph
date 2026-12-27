import { Narrative } from "./Narrative";
import { StoryArt } from "./StoryArt";
import { account, story, names, dossierRole } from "../content/story";
import { choices } from "../game/progression";
import { reading } from "../game/reading";
import { Journal } from "./Journal";
import { Formation } from "./Formation";
import { campaign } from "../content/campaign";
import { characters } from "../content/characters";

import { skillChoices } from "../content/skills";
import { isWalk } from "../content/levels";
import { selectable } from "../game/abilities";
import { Assignment } from "./Story";
import { Portrait } from "./Portrait";
import { availableRoster, deploy, difficulties, unlockedTiers } from "../game/campaign";
import { releasedMissionCount } from "../game/release";
import type { Difficulty, Session } from "../game/types";
import "./CampaignFlow.css";
import "./Welcome.css";

interface Props {
  session: Session;
  onChange: (session: Session) => void;
}

const dimensions: readonly {
  field: Exclude<keyof Difficulty, "name">;
  label: string;
  options: readonly [number, string][];
}[] = [
  {
    field: "rewinds",
    label: "Rewinds",
    options: [
      [-1, "Unlimited"],
      [3, "Three"],
      [1, "One"],
      [0, "None"],
    ],
  },
  {
    field: "preview",
    label: "Emphasized upcoming intents",
    options: [
      [1, "Next enemy"],
      [2, "Next two enemies"],
    ],
  },
  {
    field: "waveDelay",
    label: "Wave timing",
    options: [
      [0, "Next round"],
      [1, "One round later"],
    ],
  },
  {
    field: "waveExtra",
    label: "Wave size",
    options: [
      [0, "Standard"],
      [1, "One extra officer"],
    ],
  },
  {
    field: "eliteVitality",
    label: "Elite vitality",
    options: [
      [0, "Standard"],
      [1, "+1 vitality"],
    ],
  },
  {
    field: "pressureLimit",
    label: "Pressure limit",
    options: [
      [10, "10"],
      [8, "8"],
      [6, "6"],
    ],
  },
];

export function DifficultyPicker({
  value,
  onChange,
}: Readonly<{ value: Difficulty; onChange: (value: Difficulty) => void }>) {
  return (
    <fieldset className="difficulty-picker">
      <legend>Difficulty</legend>
      <div className="difficulty-options">
        {difficulties.map((preset) => (
          <button
            type="button"
            key={preset.name}
            aria-pressed={value.name === preset.name}
            onClick={() => onChange({ ...preset })}
          >
            {preset.name}
          </button>
        ))}
      </div>
      <p>
        {value.name === "Story" && "Unlimited rewinds, slower waves and more room under pressure."}
        {value.name === "Standard" && "Three rewinds per mission."}
        {value.name === "Exacting" &&
          "One rewind, larger waves, stronger elites and less room under pressure."}
        {value.name === "Custom" && "Custom settings."} Every mode shows enemy plans and exact
        damage.
      </p>
      <details>
        <summary>Customize difficulty</summary>
        <div className="custom-settings">
          {dimensions.map(({ field, label, options }) => (
            <label key={field}>
              {label}
              <select
                value={value[field]}
                onChange={(event) =>
                  onChange({ ...value, name: "Custom", [field]: Number(event.target.value) })
                }
              >
                {options.map(([number, label]) => (
                  <option key={number} value={number}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </details>
    </fieldset>
  );
}

function SkillSelection({ session, onChange, id }: Props & { id: string }) {
  const tiers = unlockedTiers(session);
  function choose(tier: number, selected: string) {
    const existing = Array.from(
      { length: tiers },
      (_, index) =>
        session.skills[id]?.[index] ??
        skillChoices.find((skill) => skill.characterId === id && skill.tier === index + 1)!.id
    );
    existing[tier - 1] = selected;
    onChange({ ...session, skills: { ...session.skills, [id]: existing } });
  }
  return (
    <div className="skill-selection">
      {Array.from({ length: tiers }, (_, index) => index + 1).map((tier) => {
        const options = skillChoices.filter(
          (skill) => skill.characterId === id && skill.tier === tier
        );
        const selected = session.skills[id]?.[tier - 1] ?? options[0].id;
        return (
          <label key={tier}>
            Tier {tier}
            <select value={selected} onChange={(event) => choose(tier, event.target.value)}>
              {options.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.name} · {skill.branch}
                </option>
              ))}
            </select>
            <small>{selectable[selected].description}</small>
            <small className="alternative">
              {options
                .filter((skill) => skill.id !== selected)
                .map((skill) => (
                  <span key={skill.id}>
                    Or {skill.name} · {skill.effect}
                  </span>
                ))}
            </small>
          </label>
        );
      })}
    </div>
  );
}

function Deployment({ session, onChange }: Props) {
  const available = availableRoster(session);
  function toggle(id: string) {
    const roster = session.roster.includes(id)
      ? session.roster.filter((entry) => entry !== id)
      : [...session.roster, id];
    if (roster.length <= 4) onChange({ ...session, roster });
  }
  return (
    <section aria-labelledby="deployment-title">
      <h2 id="deployment-title">Crew deployment · {session.roster.length}/4</h2>
      <p>
        Select a portrait to read a dossier.{" "}
        {available.length > 4
          ? "Choose four people to deploy."
          : "All four workers deploy together."}{" "}
        You can change skills before each fight.
      </p>
      <Formation session={session} onChange={onChange} />
      <div className="deployment-grid">
        {characters
          .filter((c) => available.includes(c.id))
          .map((character) => (
            <article
              className={`deployment-card ${session.roster.includes(character.id) ? "selected" : ""}`}
              key={character.id}
            >
              <Journal person={character.id} session={session} />
              <h3>{names[character.id]}</h3>
              <p className="eyebrow">
                {dossierRole(character.id, session.completed.length, session.story)}
              </p>
              <p>{character.combatIdentity}</p>
              {(available.length > 4 || session.roster.length < 4) && (
                <button
                  type="button"
                  aria-pressed={session.roster.includes(character.id)}
                  disabled={!session.roster.includes(character.id) && session.roster.length === 4}
                  onClick={() => toggle(character.id)}
                >
                  {session.roster.includes(character.id) ? "Deployed · remove" : "Add to crew"}
                </button>
              )}
              <SkillSelection session={session} onChange={onChange} id={character.id} />
            </article>
          ))}
      </div>
      {unlockedTiers(session) === 0 && (
        <p className="muted">
          Skill choices unlock after assignments 2, 4 and 6. Everyone starts with two core actions.
        </p>
      )}
    </section>
  );
}

export function Briefing({ session, onChange }: Props) {
  const definition = campaign[session.mission];
  const walk = isWalk(session.mission) && session.roster.length === 4;
  function changeDifficulty(difficulty: Difficulty) {
    onChange({ ...session, difficulty });
  }
  return (
    <main className="campaign-flow">
      <Assignment session={session} />
      <div className="launch">
        <button
          type="button"
          className="primary deploy-button"
          disabled={session.roster.length !== 4}
          onClick={() => onChange(deploy(session))}
        >
          Begin {definition.title}
        </button>
        <span>
          {walk
            ? "Walk with Crew Seven"
            : `${session.roster.length} / 4 deployed · ${session.difficulty.name}`}
        </span>
      </div>
      {!walk && (
        <>
          <Deployment session={session} onChange={onChange} />
          <details>
            <summary>Change difficulty</summary>
            <DifficultyPicker value={session.difficulty} onChange={changeDifficulty} />
          </details>
        </>
      )}
      <details className="campaign-roadmap">
        <summary>
          Campaign progress · {session.completed.length}/{releasedMissionCount} available sequences
          complete
        </summary>
        <ol>
          {campaign.slice(0, releasedMissionCount).map((mission) => (
            <li key={mission.id}>
              {session.completed.includes(mission.sequence) ? "✓" : "○"}{" "}
              {mission.sequence <= session.mission
                ? mission.title
                : "Assignment " + (mission.sequence + 1)}
            </li>
          ))}
        </ol>
      </details>
    </main>
  );
}

export function Ending({ session, onChange }: Props) {
  const position = reading(session);
  const complete =
    position && position.index === position.steps.length - 1 && !choices(session).length;
  return (
    <Narrative session={session} onChange={onChange}>
      {complete && (
        <footer>
          <h2>Crew Seven after the Turn</h2>
          <div className="ending-accounts">
            {characters.map((character) => (
              <article key={character.id}>
                <Portrait id={character.id} />
                <h3>{names[character.id]}</h3>
                <p>{account(9, character.id, session.story)?.line}</p>
              </article>
            ))}
          </div>
          <p>
            Homeomorph · A Glass Frontier story. Code licensed under MIT. React, Vite, and the
            remaining dependency notices are listed in the repository lockfile and their packages.
          </p>
        </footer>
      )}
    </Narrative>
  );
}

export function Welcome({
  loading,
  onContinue,
  onStart,
}: Readonly<{
  loading: boolean;
  onContinue: (() => void) | null;
  onStart: () => void;
}>) {
  const pages = story.opening([])[0].pages;
  const parts = pages[0].parts;
  const image = parts.find((p) => p.kind === "image");
  const copy = parts.filter((p) => p.kind === "interface");
  const title = parts.find((p) => p.kind === "heading");

  return (
    <main className="campaign-flow welcome">
      {image && <StoryArt part={image} className="welcome-art" />}
      <section>
        <p className="eyebrow">{copy[0]?.text}</p>
        <h1>{title?.text}</h1>
        <div className="welcome-actions">
          {onContinue && (
            <button className="primary deploy-button" type="button" onClick={onContinue}>
              Continue campaign
            </button>
          )}
          <button
            className={onContinue ? "new-campaign" : "primary deploy-button"}
            type="button"
            disabled={loading}
            onClick={onStart}
          >
            New campaign
          </button>
        </div>
        {loading && <p role="status">Reading local progress…</p>}
        {copy.slice(1).map((p) => (
          <p key={p.id} className="briefing-text">
            {p.text}
          </p>
        ))}
      </section>
    </main>
  );
}
