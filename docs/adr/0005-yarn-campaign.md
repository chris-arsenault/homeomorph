# 0005 — Play a frozen Yarnomancy campaign

**Status** Accepted

## Decision

The Yarnomancy manuscript is the source of truth for the campaign. Homeomorph checks in its frozen export at
`frontend/src/content/homeomorph.yarn` and the corresponding library tarball in
`frontend/vendor`. A clean build can run independently of the studio or a sibling checkout.
The package includes the campaign, character art, dialogue, instructions, comics, journal,
incidental exchanges and discoveries. The game retains its boards, roster mechanics, skills,
unit profiles, enemy intent, map artwork, sound, input and presentation.

Run `make manuscript` at the repository root to package the current Homeomorph manuscript
from production. The command freezes the working edition for export and reuses that snapshot
until the writing or shared references change. It replaces `frontend/src/content/homeomorph.yarn`.
Sulion supplies `AHARA_API_KEY` through `with-cred`. Elsewhere, supply it in the environment.

An engine change is needed for a new tactical rule. Writing, conditional dialogue,
additional introductions, debrief screens and illustrated interludes travel with the export.

## Bindings

The opening starts with the title page. The ending contains the reunion and final accounts.
Level keys follow the encounter list. Each gameplay objective key identifies a task.
Its trigger key fires at completion and a numeric suffix selects a progress step.
Walk interactions use the visited task as the trigger. Mid-mission arrivals have their own
trigger. In Before the Turn, completing the west brace reveals the depot officers and emits
`officers`. The engine also emits enter,
success, failure and surrender. The route records enemy=spared when an opponent
surrenders. The final defense consumes repair=yes, passage=yes, watch=yes and guard=yes.
Writers define how those outcomes follow from choices. Vite checks the bindings and assets.

## Incidental content and saves

Each new campaign draws a seed once. A combat activation with movement can trigger an exchange
among standing deployed crew when it ends without a story event. The board shows one line each
from up to two speakers, and objective calls appear in the mission story panel.
Each map has a field site. The depot also has a fixed notice. Local writing takes priority,
then unlocked conditional material, then general discoveries. Inspecting a marked find
costs no actions. The journal retains it. Missing one never prevents progression.

Version two keeps a screen position, route facts, seed, placement IDs, heard exchanges and
collected finds. Rewinding restores the tactical checkpoint alone. Retrying retains the
level's placements. Version one imports preserve earned assistance and infer decisions only
where the old flags allow it. Several old routes earned the same help, so optional rescues
cannot always be identified. A migrated campaign uses seed zero for reproducible retries.
