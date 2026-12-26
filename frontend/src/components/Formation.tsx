import { names } from "../content/story";
import { characters } from "../content/characters";
import { deploymentPoints, encounters } from "../content/encounters";
import { deploy } from "../game/campaign";
import { forecastIntents } from "../game/intents";
import type { Session } from "../game/types";

interface Props {
  session: Session;
  onChange: (session: Session) => void;
}

export function Formation({ session, onChange }: Props) {
  if (!encounters[session.mission].enemies.length || session.roster.length !== 4) return null;
  const battle = deploy(session).battle!;
  const [first] = forecastIntents(battle);
  function swap(slot: number, id: string) {
    const roster = [...session.roster];
    const other = roster.indexOf(id);
    roster[other] = roster[slot];
    roster[slot] = id;
    onChange({ ...session, roster });
  }
  return (
    <fieldset className="formation">
      <legend>Starting positions</legend>
      <div>
        {deploymentPoints.map(({ x, y }, index) => (
          <label key={y}>
            {index < 2 ? "North" : "South"} · {x},{y}
            <select
              value={session.roster[index]}
              onChange={(event) => swap(index, event.target.value)}
            >
              {characters
                .filter((c) => session.roster.includes(c.id))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {names[c.id]}
                  </option>
                ))}
            </select>
          </label>
        ))}
      </div>
      {first && (
        <p role="status">
          First enemy · {first.name} · {first.description}
        </p>
      )}
      <small>Choose a name to swap places. You decide who acts first on the board.</small>
    </fieldset>
  );
}
