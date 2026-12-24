import reunion from "../assets/reunion.webp";
import { Journal } from "./Journal";
import { Formation } from "./Formation";
import { useState } from "react";
import { campaign } from "../content/campaign";
import { characters } from "../content/characters";
import { encounters } from "../content/encounters";
import { skillChoices } from "../content/skills";
import { epilogueAccounts, isWalk } from "../content/testimony";
import { selectable } from "../game/abilities";
import { Assignment, Conversation } from "./Story";
import { Portrait } from "./Portrait";
import {
  advance,
  availableRoster,
  deploy,
  difficulties,
  skillMilestones,
  unlockedTiers,
} from "../game/campaign";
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
    field: "reinforcementDelay",
    label: "Reinforcement delay",
    options: [
      [-1, "One round earlier"],
      [0, "Authored timing"],
      [1, "One round later"],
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
    field: "optionalRounds",
    label: "Time limits from mission 2",
    options: [
      [3, "Primary +2 rounds · optional +3"],
      [0, "Standard"],
      [-2, "Primary −1 round · optional −2"],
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
        {value.name === "Story" && "Unlimited rewinds, extra time and later reinforcements."}
        {value.name === "Standard" && "Three rewinds per mission."}
        {value.name === "Exacting" &&
          "One rewind, tighter deadlines, earlier reserves and stronger elites."}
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
              <h3>{character.name}</h3>
              <p className="eyebrow">{character.role}</p>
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
          Skill choices unlock after Receiving Light, The Unreceived and The Quiet Map. Everyone
          starts with two core actions.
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
        <summary>Campaign progress · {session.completed.length}/10 sequences complete</summary>
        <ol>
          {campaign.map((mission) => (
            <li key={mission.id}>
              {session.completed.includes(mission.sequence) ? "✓" : "○"} {mission.title}
            </li>
          ))}
        </ol>
      </details>
    </main>
  );
}

const drills = [
  "Back from the dock, the crew rehearses the escape in pairs. Each pair takes a turn getting the other through the barrier.",
  "The cook talks the crew through the old escape routes under the orchard. Try her shortcuts after the truce.",
  "Nera shows the crew where the fleet’s armour opens when the guns turn. She joins you at the works.",
];

function choicePrompt(mission: number) {
  if (mission === 9) return "How will you spend the first morning?";
  if (mission === 8) return "One tow. What comes with us?";
  return "What does the crew do?";
}

export function Debrief({ session, onChange }: Props) {
  const encounter = encounters[session.mission];
  return (
    <main className="campaign-flow debrief">
      <p className="eyebrow">Crew Seven · After the crossing</p>
      <h1>{campaign[session.mission].title}</h1>
      <p className="briefing-text">{encounter.resolution}</p>
      <div className="report">
        <Conversation session={session} />
        <section>
          <h2>{choicePrompt(session.mission)}</h2>
          <div className="story-choices">
            {encounter.choices.map(([flag, label, consequence]) => (
              <button type="button" key={flag} onClick={() => onChange(advance(session, flag))}>
                <strong>{label}</strong>
                <span>{consequence}</span>
              </button>
            ))}
          </div>
          {skillMilestones.includes(session.mission) && (
            <p className="unlock-notice">
              {drills[skillMilestones.indexOf(session.mission)]} Choose tier{" "}
              {skillMilestones.indexOf(session.mission) + 1} skills before the next fight.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

export function Ending({ session }: Readonly<{ session: Session }>) {
  const accounts = epilogueAccounts(session.flags);
  const morning = encounters[9].choices.find(([flag]) => session.flags.includes(flag));
  return (
    <main className="campaign-flow ending">
      <p className="eyebrow">Aftershape · campaign complete</p>
      <div className="reunion">
        <img
          src={reunion}
          alt="Mara and her mother lean together laughing. Her mother holds up a single spiral of orange peel."
        />
        <div>
          <h1>“By a thumb’s width.”</h1>
          <p className="briefing-text">
            Mara lays the two peels side by side. “She always wins by a thumb’s width.”
          </p>
          <p className="briefing-text">{morning?.[2]}</p>
        </div>
      </div>
      <div className="ending-accounts">
        {characters.map((character) => (
          <article key={character.id}>
            <Portrait id={character.id} />
            <h2>{character.name}</h2>
            <p>{accounts[character.id]}</p>
          </article>
        ))}
      </div>
      <p className="closing-line">The bell rings twice. From across the water, two more rings.</p>
      <p>
        Homeomorph · A Glass Frontier story. Code licensed under MIT. React, Vite, and the remaining
        dependency notices are listed in the repository lockfile and their packages.
      </p>
    </main>
  );
}

export function Welcome({ onStart }: Readonly<{ onStart: (difficulty: Difficulty) => void }>) {
  const [difficulty, setDifficulty] = useState<Difficulty>(difficulties[1]);

  return (
    <main className="campaign-flow welcome">
      <section>
        <p className="eyebrow">The Glass Frontier · Tactical RPG</p>
        <h1>Homeomorph</h1>
        <p className="briefing-text">
          Every seventeen years, the streets of Nacre change places. Last time, a whole district
          fell out of the sky. Tonight, its bells are ringing.
        </p>
        <DifficultyPicker value={difficulty} onChange={setDifficulty} />
        <button className="primary deploy-button" type="button" onClick={() => onStart(difficulty)}>
          Start campaign
        </button>
      </section>
    </main>
  );
}
