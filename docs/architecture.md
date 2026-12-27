# Architecture

Homeomorph uses the smallest architecture that can support an authored tactical campaign.

## Boundaries

`content` contains typed definitions and validators. It may depend on shared value types but never
on React or browser APIs. `game` contains pure deterministic state transitions and queries. It may
read content definitions but never render. `components` renders content and game state,
issues commands and leaves rules in `game`.

```text
content definitions ──┐
                     ├── game rules ── serialized campaign state
authored maps ────────┘       │
                              └── React presentation and input
```

## State

Version two tracks completed missions, deployment, skills, difficulty, story facts, and the current
screen. Each campaign also retains its incidental seed, placements, finds, heard exchanges,
mission snapshot and activation checkpoint. Save data uses JSON in IndexedDB
with a localStorage fallback. Available stores receive timestamped copies; load selects the newest.
The `storage` boundary validates imported and persisted data before passing it to the game. Migration
functions are required before a released schema changes. `storage/oldRules.ts` returns a battle saved
under the earlier objective rules to its briefing and keeps the rest of the campaign. Content definitions and transient UI state
do not enter saves.

## Determinism

Combat commands are plain data. Given identical content, state, and commands, rules produce identical
results. No domain code reads the clock, DOM, network, or unseeded random values. If later presentation
uses cosmetic randomness, it must not affect state and receives a separate seeded source.

## Content

The [frozen campaign](adr/0005-yarn-campaign.md) supplies presentation stages, journal entries,
triggered writing and consequences. The game binds them to encounter keys at build time.
Combat profiles, skills and enemy roles live in typed arrays. Validation runs
in tests and Vite startup. Maps use versioned JSON validated at build time. Prefer direct
references by stable ID over inheritance or an entity-component framework.

## Presentation

React owns menus, panels, focus and input translation. Canvas renders terrain behind an
accessible grid of buttons containing SVG miniatures. Animations compare successive snapshots
and run independently of the command clock. The end preview executes the same pure transition
as the End activation button, including remaining enemies and the round boundary.

The sound component starts Web Audio after a user gesture. The score module decodes the active
cue and fades between missions. Volume is a local browser preference. Music, illustrations and
effects have no role in game state or saves. See [offline packaging](adr/0003-offline-game.md).

## Deployment

Vite builds one self-contained offline file and a separate static site with relative URLs.
The hosted game loads the visible artwork and the active music cue on demand. The CI job
hands only `frontend/dist-web/` to the [Frontier Arcana publisher](adr/0004-frontier-arcana.md).
Browser saves stay with their origin. Export and import a save to move between editions.

## Reading between assignments

The reader advances at the screen breaks in the Yarnomancy Experience. Each screen keeps its
visible pages together in authored order. Screens with comics use the wider reader, and
choices can reveal a response on the current screen or lead to the next authored screen.
The briefing’s trailing mission material opens in tactical setup after the story screens.

The tactical record stores authored radio cues by gameplay passage ID. Cues triggered by the
same command display together in order, with the narration, speakers, and instructions supplied
by the manuscript. The save reader restores legacy radio text to passage IDs when it exactly
matches an authored cue. Mission story, completed visits, briefings and opened field finds
share a reading panel below the board.

Ambient exchanges are selected at the end of a movement activation only if it produced no
story cues or discoveries. The battle and its rewind checkpoint count story events so that
the quiet interval survives a save and reload. The campaign remembers heard exchanges. Their
on-board speech bubbles are transient and show at most two speakers, one line per speaker.

Each reading position keeps its authored screen ID and index. Earlier saves can recover their
position from the placement and passage IDs when an authored break moves them to a new screen.
Existing saves at tactical setup remain deployable. The interlude's mission index points to
the upcoming mission, while its pages belong to the previous mission. The journal derives
its entries from completed levels, specific decisions and collected finds. Its open state
and current selection are transient.

The episode includes the last released level's debrief, choices, and closing interlude. The
continuation splash appears at the first screen of the next level, and the save keeps that
position. To release more, move `episodeEnd` in `frontend/campaign-release.ts` to the stable key
of the last playable level and rebuild. Use `aftershape` for the full campaign. The complete
script and assets ship in each build, and the release boundary controls what the player can
reach in the game.
