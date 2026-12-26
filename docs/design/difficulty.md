# Difficulty and Tuning

## Modes

| Setting  | Highlight | Rewinds   | Reserve | Elite vitality | Primary limit | Optional limit |
| -------- | --------- | --------- | ------- | -------------- | ------------- | -------------- |
| Story    | Next two  | Unlimited | Round 6 | Standard       | +2 rounds     | Round 10       |
| Standard | Next      | Three     | Round 5 | Standard       | Authored      | Round 7        |
| Exacting | Next      | One       | Round 4 | +1             | −1 round      | Round 5        |

All declared enemy plans can be inspected on every setting. The primary adjustment starts
in Runaway. Receiving Light always gives seven rounds. The last playable round
also caps the optional limit. The depot visits and orchard walk have no time limit.

Custom play exposes five controls. The time setting adjusts primary and optional deadlines
together. Reserves, highlighted plans, elite vitality and rewinds are independent.
Reinforcements try (10,1), (10,7), then (9,1) and wait if all three are blocked.

## Standard target

Standard is tuned for a player familiar with turn-based tactics but unfamiliar with Homeomorph.
The player should understand why a mission failed and identify a different plan without searching
outside the game. Primary objectives allow at least one recoverable mistake; completing every
optional objective in one run may require strong play.

The prologue has no deadline and introduces retrieval officers at the west brace.
Receiving Light gives the crew more practice against officers. Runaway adds protection and paired work.
A restart returns to deployment and keeps earlier decisions. Later missions target twenty to thirty-five minutes and never exceed
twelve rounds.

## Tuning order

Tune in this order so numbers do not conceal structural problems:

1. Verify the objective is readable and reachable with every legal roster.
2. Verify enemy intents create at least two credible responses.
3. Verify shift previews provide time to act and never invalidate the primary objective.
4. Adjust terrain, reinforcement route, and deadlines.
5. Adjust individual power or vitality only after spatial changes fail.
6. Test optional objectives and story assistance separately from baseline completion.

## Encounter worksheet

Every mission implementation must record:

- shortest unopposed rounds to each primary objective;
- initial enemy roles and exact reinforcement rounds/tiles;
- shift rounds and affected gates;
- expected player damage received by round, using deterministic previews;
- which roster and skill combinations were tested;
- first failure cause and whether the game communicated it beforehand;
- completion time and remaining rewinds on Standard.

These are observations, not a universal balance formula. They create evidence that agents can use
instead of improvising difficulty from feel.

## Acceptance gates

- Three testers outside the implementation loop can complete missions 0–2 without instruction.
- Every mission is completed on Standard with at least three different four-person rosters.
- Every tier-three skill is useful in three missions and mandatory in none.
- No test failure depends on an intent, reinforcement, shift, or condition the player could not inspect.
- Exacting increases planning pressure without making the same correct plan merely take longer.

## Comparing strategies

Run `pnpm exec vitest run src/game/trials/balance.test.ts src/game/engine.test.ts` from
`frontend`. Each comparison starts from deployment with Mara, Iven, Sela and Tarn in that
order, their earned default skills, no assistance and no rewinds spent. Each trial is
deterministic. Results describe specific routes, not probability of success for a new player.

- The [simple player](../../frontend/src/game/trials/simple.ts) uses roster order. It interacts
  whenever it can, strikes the weakest target in reach and otherwise moves closer to a goal
  by grid distance. It never selects a skill.
- The [planning player](../../frontend/src/game/trials/plan.ts) prioritizes threatened crew,
  then nearby work. It uses corridors, cover, Traverse, Slip Route and Tool Strike, prioritizes
  engineers and pending attacks, and leaves a worker at the kitchen switch.
- Fixed order changes just the planning player's activation order. Fight first attacks available
  enemies before advancing, even when their strike has already resolved. Both still do nearby work first.

The simple player won five of seven fights on Standard and four on Exacting. It missed the
Quiet Map deadline and started the ferry crossings too late on Standard. The planning player won all
seven fights on each preset. Fighting first ran the Quiet Map two rounds earlier and saved
eight vitality at the lock relays. In The Last Tram, the same priority cost four rounds. Both
routes kept the same amount of crew vitality there.

The first kitchen call allows more room to recover. The simple route finishes in round five
of six. The Last Tram needs a third round on the switch, and the crew faces two more opponents.
The crew can start guiding ferries immediately or clear the approaches first. Each crossing
round is independent. No particular speaker or skill is required.

### Standard results

Cells give the winning round and combined crew vitality remaining out of 29. A loss shows
the round on which play ended. The optional column gives the winning round for a separate
trial that prioritizes the side task. A detour can send the crew down a safer route. The two walks have no opponents or side tasks and are omitted from this comparison.

| Mission         | Simple | Planning | Fixed order | Fight first | With optional |
| --------------- | ------ | -------- | ----------- | ----------- | ------------- |
| Receiving Light | 3 / 23 | 3 / 27   | 3 / 24      | 3 / 29      | 3             |
| Runaway         | 3 / 26 | 3 / 23   | 4 / 22      | 3 / 27      | 4             |
| The Unreceived  | 5 / 16 | 4 / 27   | 3 / 17      | 4 / 26      | 4             |
| The Quiet Map   | Lost 7 | 6 / 16   | 5 / 18      | 4 / 20      | 7             |
| A Safe Shape    | 6 / 21 | 5 / 18   | 4 / 25      | 5 / 26      | 4             |
| The Last Tram   | Lost 5 | 3 / 21   | 5 / 16      | 7 / 21      | 6             |
| Homeomorph      | 8 / 12 | 6 / 21   | 6 / 18      | 7 / 21      | —             |

### Encounter worksheet

Arrival gives the earliest round within a tile of each primary objective in list order,
considered independently. It assumes normal movement with an action left to interact,
an empty opening board and no prerequisite work. At either kitchen switch this conservative estimate leaves an action unused. Spending both actions on movement can reach the line earlier. Damage gives vitality lost per round
by the planning player. Idle loss assumes the crew ends every activation without acting.
The queue, pressure meter and round counter show the respective threats before resolution.

| Mission         | Arrival   | Activations | Damage by round | Idle loss |
| --------------- | --------- | ----------- | --------------- | --------- |
| Before the Turn | 1/2/2     | 6           | 0/0             | —         |
| Receiving Light | 1/2/2     | 11          | 0/2/0           | Crew R6   |
| Runaway         | 2/2       | 10          | 0/4/2           | Crew R5   |
| The Unreceived  | 1/2/2     | 16          | 0/0/2/0         | Line R5   |
| One Crossing    | 1/2/2/2   | 6           | 0/0             | —         |
| The Quiet Map   | 2/2/2     | 21          | 0/6/3/3/1/0     | Crew R6   |
| A Safe Shape    | 2/2/2     | 15          | 0/9/0/2/0       | Lock R4   |
| The Last Tram   | 1/2/2     | 12          | 3/3/2           | Crew R4   |
| Homeomorph      | 1/2/2/2/2 | 20          | 2/0/3/3/0/0     | Lock R3   |
| Aftershape      | 1/2/2/2/1 | 7           | 0/0             | —         |

| Mission | Initial opposition in activation order                   | Reserve  | Standard last round |
| ------- | -------------------------------------------------------- | -------- | ------------------- |
| 1       | Officer, officer                                         | —        | 7                   |
| 2       | Officer, carrier, officer, auxiliary                     | Officer  | 7                   |
| 3       | Drone, officer, carrier, officer                         | Drone    | 6                   |
| 5       | Surveyor, coordinator, officer, surveyor, drone          | Officer  | 7                   |
| 6       | Engineer, rig, officer, carrier, officer, drone          | Engineer | 7                   |
| 7       | Coordinator, officer, carrier, auxiliary, officer, drone | Officer  | 7                   |
| 8       | Surveyor, officer, coordinator, rig, engineer, engineer  | Officer  | 8                   |

See [level routes](levels.md#playable-routes) for shifts. Standard tests also exercise all
five roster omissions after Nera joins, prioritizing fights in the finale. Separate runs
complete the finale with each roster without unlocked skills, using fixed activation order
and the planning player's route and combat decisions. Earlier missions have one legal roster.
These checks do not establish mastery of every build, human play time or comprehension.
