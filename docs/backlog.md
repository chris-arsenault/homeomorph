# Backlog

## Current playable build

The offline campaign includes all ten sequences, [illustrations](art-prompts.md), animated
miniatures, [music](music/README.md), conversations and a playable epilogue. Automated players
win every fight on all three difficulties and with every roster after Nera joins. The [worksheet](design/difficulty.md) records encounter pressure.

The next playtest should ask unfamiliar players to predict an enemy response and an approaching
shift, find an optional route and explain a consequence of their choices. Measure encounter length
and assess music repetition over a whole session. Physical touch devices and the six-to-eight-hour
target still need human validation.

## Production roadmap

### Tactical redesign — playtest next

The contested objectives, waves and both walk puzzles are built. Their automated
[checks](design/difficulty.md#automated-checks) pass. People still need to judge whether the fights
are fun and clear. Watch the pace of The Unreceived. Check that the larger boards in
Receiving Light, A Safe Shape, The Last Tram and Homeomorph feel worth the extra walking.

The Yarnomancy Gameplay cards still show board images of the earlier layouts.

### Proof of rules — implemented

- Define board, unit, objective, intent, command, and shift-event state.
- Implement movement reachability and line of sight with exact previews.
- Implement alternating activations, Guard, Marked, Restrained, and incapacitation.
- Render one gray-box board with keyboard, pointer, and touch input.
- Add activation-start undo and versioned local save.
- Build the proof room defined in `design/scope.md`.

### Production test — player validation remains

- Define versioned authored map JSON and validation.
- Build objective and dialogue scripting from small declarative triggers.
- Implement mission 2 with three enemy roles and no bespoke engine paths.
- Establish final-size character, tile, effect, interface, and audio samples.
- Run the first external comprehension test and record encounter worksheets.

### Campaign alpha — playable, tuning remains

- Implement remaining enemy roles and all five core kits.
- Build missions in dependency order: 3, 5, 6, 4, 7, 8, then prologue and epilogue.
- Add skill tiers only after baseline missions are completable with core kits.
- Integrate story flags, scene variants, and finale assistance.

Anything not traceable to these stages or the fixed content budget remains uncommitted.
