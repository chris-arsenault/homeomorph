# Art and Audio Direction

## Visual premise

Nacre looks maintained. Its strangeness comes from relationships between ordinary, repaired places:
a tiled clinic threshold opening onto a wet orchard wall, or transit markings continuing across what
was a ceiling yesterday. Avoid generic ruin, endless neon, and visual noise that makes poverty or
decay stand in for worldbuilding.

## Camera and assets

Use a fixed oblique top-down square grid rather than true isometric geometry. Characters occupy one
tile and read at small sizes. Maps use modular floor, wall, threshold, cover, and prop pieces with
authored decoration passes. A map shift swaps connections and a limited set of tiles; it does not
require deforming an entire scene.

The initial asset budget is:

- five protagonist silhouettes with four directional poses and a small shared animation set;
- seven human enemy silhouettes, with the linebreaker as the only large unit;
- two drones;
- four environment kits with day, emergency, and Turn lighting states;
- approximately twenty effect icons and thirty skill/interface icons;
- dialogue portraits use limited color and expression overlays rather than full animation.

## Color language

- Nacre: warm ceramic, repair-metal gray, plant green, and nacreous transition highlights
- Safekeeping: clean bone panels, rescue orange, dark blue restraints, and rigid straight indicators
- Player intent: cyan; enemy intent: amber; immediate danger: vermilion; assist/surrender: spring green
- Long Turn preview: a moving violet edge pattern, always paired with shape and text for accessibility

The Safekeeping must look like a rescue organization that became an occupying force, not an evil
empire. Nacre must show neglect and unequal maintenance without becoming a slum aesthetic.

## Interface

The board is primary. Selecting a unit shows reachable tiles, exact outcomes, the activation queue,
and any scheduled shift. A single information panel explains the hovered action in ordinary
language. Never require icon memorization; icons always have text labels or accessible names.

Support keyboard navigation, reduced motion, scalable text, color-independent intent patterns, and
subtitles from the first playable build. Touch targets are at least 44 CSS pixels.

## Audio

Nacre's sound is civic and material: ventilation rhythms, ceramic resonance, tools, distant public
announcements, and voices passing through unexpected thresholds. Safekeeping sound uses calm rescue
protocols and exact tones whose repetition becomes controlling, not horror stingers.

Music uses a small motif set rearranged as adjacencies change. The finale combines themes associated
with staying, passage, and Safekeeping rather than assigning heroism to one culture's instrumentation.

## Playable presentation

The [painted title, six district views and ten portraits](../art-prompts.md) establish how
Nacre looks at street level. On the grid, each of the five crew members and eight opposing roles
has a distinct miniature. Movement follows the route. Health changes, completed objectives and
threshold shifts briefly highlight their tiles. Reduced motion leaves the resulting state visible
immediately.

The [score](../music/README.md) gives each sequence its own loop. The title borrows the garden
cue and the final report returns to the depot. Short tones accompany orders, injuries, objective
progress, route changes and mission results. Every decision remains possible with sound muted.

## Intermission pages

Use nine four-panel pages in the same inks and gouache as the portraits. Keep the faces,
workwear and machinery consistent with the [reference sheets](../art-prompts.md).
The [page directions](../comic-prompts.md) specify the action. Set dialogue and narration as
scalable text with a description for each panel. Read across the top row, then the lower row.
On narrow screens, stack the same four panels in reading order. The player turns the page.
