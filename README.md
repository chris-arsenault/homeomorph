# Homeomorph

Seventeen years ago Mara cut a bridge and watched a whole district fall out of the sky.
Today its garden bell rings. A rescue fleet has come to pin the streets of Whorl in place.
Get a maintenance crew through the blockade as the city turns.

Homeomorph is a deterministic, turn-based tactical shooter set in the Glass Frontier.
Play nine missions and an epilogue across six hand-built districts. Deploy four of the five
protagonists, read enemy plans and decide which routes to protect before the streets move.
The crew's choices come back in conversations, help during the final defense and the accounts
people give in the epilogue.

The game includes [illustrated scenes and portraits](docs/art-prompts.md), animated tactical
miniatures and a [ten-piece Voltaflora score](docs/music/README.md). The
[encounter worksheet](docs/design/difficulty.md) records automated routes. Human playtests
are still needed to measure campaign length and difficulty.

The [Yarnomancy campaign](docs/adr/0005-yarn-campaign.md) is the source of truth for the story. Listen to the crew
channel during play and inspect ✧ markers from **Field finds** at no action cost. Reopen collected
pages under **Journal → Finds**.

## Play offline

Open `frontend/dist/index.html` in a desktop browser. The file contains the whole game and can be
copied on its own. To create it from a fresh checkout, install the dependencies as described below
and run `pnpm build` from `frontend`. No server is required to play.

Choose **Start campaign** and **Begin Before the Turn**. Select Mara Ell, then the gold
**1** on the map. Confirm **Move**, then **Interact** to brace the west rail. Check the
officers’ declared plans before ending the activation. Then send the others toward **2** and
**3**. Story difficulty gives unlimited rewinds.

Saves from the earlier orchard escort resume at the truce with the crew together at the entrance. Completed stops and help earned carry over. Select a completed stop to read its account.

Music starts on the first click or keypress. The speaker button toggles sound. Wider screens
also show a volume slider. Sound settings stay on the device.

## Field journal and comics

Open **Journal** from the title screen or at any point in play. The **Dossiers** follow ten people
through the Turn. Select a crew portrait during deployment to open that person’s file. The
**Encyclopedia** covers Whorl, its people and the events that change their lives. Both
sections fill in as the crew learns more.

Each crossing between assignments includes a comic. The game
saves on that page. Choose **Continue** to open the next assignment, or use **Journal → Comics**
to reread earlier pages. The book uses the same text size as the game and can be closed with Escape.

## Start here

- [Design index](docs/design/README.md)
- [Game pillars](docs/design/pillars.md)
- [Campaign and levels](docs/design/levels.md)
- [Story](docs/design/story.md)
- [Combat](docs/design/combat.md)
- [Cast and skill trees](docs/design/cast.md)
- [Scope and completion gates](docs/design/scope.md)
- [Canon boundary](docs/canon-boundary.md)

## Development

Requires Node.js 24.12.0 and pnpm 10.29.3.

```sh
cd frontend
corepack enable
pnpm install
pnpm dev
```

From the repository root, `make ci` runs linting, formatting checks, type checking, unit tests,
and both production builds. Individual targets are also available.

## Playing

Choose a difficulty and deploy four crew members. Swap starting positions to preview the first
enemy plan. Skill choices unlock after Receiving Light, The Unreceived and The Quiet Map.
You can switch them before every fight. The orchard and the epilogue are puzzles without
combat. Get everyone across the timed crossings before the ferry leaves, then hold streets open for
one another. Select a completed visit to read the account again.

A standing teammate on or beside the same marker doubles interaction progress. An enemy on or
beside a marker blocks work there. Hold objectives count when a round ends with a worker at the
marker and no enemy beside it. Progress brings more opponents, and so does a round without any. Their arrival tiles are shown. The [balance notes](docs/design/difficulty.md)
compare routes and difficulty settings.

Select a ready person, choose an action, inspect a board tile, and confirm the preview. Each activation has two AP and one attack. Check **If you end now** for
changes to crew health, conditions and the lock. Ending resolves the next declared enemy action.
After the final crew member, all remaining enemies act.

Arrow keys inspect the board. Enter selects a ready crew member or a target. Tab reaches the
action controls. Selecting an objective or enemy in the list locates its tile. Solid lines show the
selected move. Dashed lines show the next enemy route and dotted red lines show its attack. Touch and mouse use the
same inspect-and-confirm flow. The header offers larger text, save export, and save import.

Objectives win missions, and enemies fight for them. If the board empties, the next objective
completes or calls its wave. Isolated injured people can surrender. Rewinds restore the start of the
last activation, including enemy consequences. Restarting a mission preserves earlier choices.

Progress saves after each change, using IndexedDB and a localStorage fallback. Export a JSON backup
before moving the game file, clearing browser data or changing devices. Imports validate the complete snapshot before
offering to replace progress. No accounts, telemetry, or cloud saves are used.

## Architecture

The application is a browser-only React and TypeScript project built with Vite. Authored game
content and the frozen .yarn package live in `frontend/src/content`. Deterministic rules live in
`frontend/src/game`. The React layer renders those contracts. There is no server, account,
telemetry, live economy, procedural campaign, or runtime dependency on canon repositories.

## Publishing

A push to `main` publishes the verified web build at
[frontierarcana.com/homeomorph/](https://frontierarcana.com/homeomorph/). Pull requests and
manual checks build both editions without publishing. See the
[publishing decision](docs/adr/0004-frontier-arcana.md) for the artifact boundary.

To preview locally, run `pnpm build` followed by `pnpm exec vite preview` in `frontend`.
The web edition fetches pictures and music during play. Use the single-file edition above for
a trip offline. Export a save before switching between editions and import it at the destination.

## License

[MIT](LICENSE)
