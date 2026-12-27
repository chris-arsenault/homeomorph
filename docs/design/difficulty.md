# Difficulty and Tuning

## Modes

| Setting  | Highlight | Rewinds   | Waves             | Elite vitality | Pressure limit |
| -------- | --------- | --------- | ----------------- | -------------- | -------------- |
| Story    | Next two  | Unlimited | One round later   | Standard       | 10             |
| Standard | Next      | Three     | Next round        | Standard       | 8              |
| Exacting | Next      | One       | One extra officer | +1             | 6              |

All enemy plans and announced waves can be inspected on every setting. Tactical missions have no
round limit. Enemy clocks and incoming waves supply the pressure.

## Integration tests

Every tactical mission must pass all seven.

1. **Dead time.** No round passes with work left and nobody hostile standing or announced.
2. **Remove the enemies.** Without them the objective stops being interesting. If it plays the
   same, enemies are not contesting it.
3. **Remove the objective.** The best positions, targets or activation order must change.
4. **Contest.** Enemies can block, damage or reverse progress, and they try to.
5. **Escalation.** Progress brings a visible response. The final objective is won under pressure.
6. **Strategy.** A sensible mix of shooting and objective work beats both extremes.
7. **Variety.** The mission asks for a different fight from its neighbours.

### Automated checks

Run three deterministic players on every tactical mission and difficulty:

- **Clear first** never works while an enemy stands.
- **Rush** works or advances and only shoots someone blocking an objective.
- **Mixed** weighs threats against progress.

Gates on Standard:

- Mixed wins with every tested roster.
- No player sees a round break test 1.
- At least one enemy is standing or arriving when the last primary objective completes.
- Rush loses, or finishes with at least two workers incapacitated.
- Clear first loses, or finishes at least two rounds later or six vitality worse than mixed.

Mixed must also win on Story and Exacting. When a mission fails a gate, change the mission. Rosters are checked in missions
6–8, where any four of the five workers can deploy.

Walk puzzles need a solver. One Crossing must have a solution, and sending each worker to the nearest
stop must miss the ferry. Aftershape must have a solution from every reachable position and
require at least two workers to hold streets for each other.

These checks catch broken structure. People must judge whether the fights are fun.

## Tuning order

1. Make enemies contest the objective.
2. Place cover, flanks and entries so each round has two credible plans.
3. Adjust wave composition and what triggers each wave.
4. Time the shift so it changes both sides' positions.
5. Adjust individual power or vitality last.

## Baseline that prompted the redesign

Measured on 2026-12-27 on Standard with Mara, Iven, Sela and Tarn and default skills. The clear-first
script shot everyone before working, then used the planning player to finish. Four crew turns make a round.

| Mission         | First clear | Crew turns with no enemies standing | Result            |
| --------------- | ----------- | ----------------------------------- | ----------------- |
| Receiving Light | Round 2     | 4                                   | Won               |
| Runaway         | Round 3     | 4                                   | Won               |
| The Unreceived  | Round 4     | 5                                   | Won               |
| The Quiet Map   | Round 4     | 6                                   | Won               |
| A Safe Shape    | Round 4     | 7                                   | Won               |
| The Last Tram   | Round 5     | 1                                   | Lost, hold missed |
| Homeomorph      | Never       | 0                                   | Lost to pressure  |

## Results after the redesign

Standard, same crew, measured with the current [trial players](../../frontend/src/game/trials). Full
crew vitality is 29. No player saw a round with work left and nobody hostile standing or announced.

Each cell gives the winning round, the vitality left and anyone incapacitated.

| Mission         | Mixed           | Clear first      | Rush              |
| --------------- | --------------- | ---------------- | ----------------- |
| Before the Turn | 6, 29           | 7, 21, one down  | 6, 15, two down   |
| Receiving Light | 6, 21           | 10, 29           | Lost              |
| Runaway         | 9, 25           | 19, 7, two down  | 10, 2, two down   |
| The Unreceived  | 12, 28          | 13, 14, one down | 9, 5, three down  |
| The Quiet Map   | 10, 23          | 12, 26           | 11, 2, three down |
| A Safe Shape    | 10, 21          | 13, 19           | 11, 8, two down   |
| The Last Tram   | 9, 29           | 18, 26           | 13, 1, three down |
| Homeomorph      | 9, 22, one down | Lost             | Lost              |

The Quiet Map, Receiving Light and A Safe Shape punish clearing first mainly with time. The Unreceived
takes the mixed player twelve rounds, and The Quiet Map and A Safe Shape take ten. The target is six
to nine. Watch their pace first in playtests.

## Human acceptance

- Three testers outside the implementation loop complete missions 0–3 without instruction.
- Testers can say what the enemy was trying to do and why a failed plan failed.
- No tester describes any part of a tactical mission as cleanup.
- Every tier-three skill is useful in three missions and mandatory in none.
- Exacting changes plans. It does not merely make fights longer.
