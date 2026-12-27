# Homeomorph Agent Guide

Homeomorph is a browser-only, turn-based tactical shooter in the Glass Frontier. Preserve its
small authored scope and legible deterministic rules.

## Read before changing the game

1. `docs/design/README.md`
2. `docs/design/pillars.md`
3. The focused design document for the system being changed
4. `docs/canon-boundary.md` for setting or story work
5. `docs/architecture.md` for implementation boundaries

When code and design disagree, stop and resolve the design contract. Do not silently make the
TypeScript implementation the source of truth.

## Non-negotiable constraints

- One habitat, one primary opposing society, five protagonists, eight tactical missions, one
  walk puzzle and a playable epilogue puzzle.
- Four units deploy. Units receive two action points. Attacks are deterministic.
- Enemy intent and habitat shifts are shown before they resolve.
- This is a turn-based tactical shooter. Every tactical objective is a combat problem that enemies
  contest, and the fight lasts until the mission ends. See `docs/design/combat.md#objectives`.
- The two story walks have no combat and must be real spatial or timing puzzles.
- Defeat means incapacitation unless a story event explicitly says otherwise.
- No procedural levels, random loot, crafting, base building, relationship simulation, open
  world, branching campaign graph, online services, or metaprogression.
- Story choices alter scenes, assistance, optional objectives, and epilogues—not level count.
- New names and facts in this repository are proposal canon until accepted upstream.

## Code boundaries

- `frontend/src/content`: typed authored definitions and validation; no React or browser APIs.
- `frontend/src/game`: pure deterministic rules; no React, DOM APIs, clocks, or unseeded random.
- `frontend/src/components`: presentation and interaction only.
- Keep files under 400 lines and functions under 75 lines. Prefer explicit data over abstraction.
- Use component-local plain CSS and shared variables in `styles.css`; do not use inline styles.
- Add tests for rules, validators, and defects. Do not test framework wiring for its own sake.

## Commands

Run from `frontend` unless noted:

- `pnpm dev` — local browser build
- `pnpm lint` — lint
- `pnpm typecheck` — TypeScript checks
- `pnpm test` — unit tests
- `pnpm build` — production build
- `make ci` — complete repository check from the root

Use pnpm only. Update design documents with material rule or scope changes. Add an ADR when a
durable architectural decision changes.

## Git and deployment

Use imperative commit messages and keep commits focused. Never commit secrets.
Frontier Arcana is the only deployment target. A push to `main` publishes the verified
`frontend/dist-web/` artifact at `https://frontierarcana.com/homeomorph/`. Keep the offline
file at `frontend/dist/index.html` and preserve local play without a server.
