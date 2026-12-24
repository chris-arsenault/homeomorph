# 0003 — A self-contained offline game

**Status** Accepted

## Context

Players should be able to open the build from disk and keep playing offline. Browsers can
block imports between separate files opened from a local directory.

## Decision

Vite embeds the illustrations and rendered music as data URLs. A build-only plugin folds
the generated JavaScript and CSS into `dist/index.html`. It fails the build if an output
cannot be embedded. The score sources and rendering tools stay outside the game.

## Consequences

One file carries the entire game. Each offline build carries the cost of all ten compressed cues,
though playback decodes only the current one and briefly overlaps cues during transitions.
Browser saves belong to the local browser and can depend on the file location. Export a
backup before moving the game. Running the game requires no server or credentials.
