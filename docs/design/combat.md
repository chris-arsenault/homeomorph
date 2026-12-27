# Combat

## Format

- Authored square-grid maps viewed from an oblique top-down angle
- Four deployed heroes from a fixed roster of five
- Alternating individual activations; the player chooses the next ready hero, then the enemy side
  resolves one declared intent
- Two action points per unit activation
- Six to eight rounds available on Standard, with earlier completion possible. Target human duration is twenty to thirty-five minutes per combat mission.
- Keyboard, mouse, and touch-capable controls; no timing or dexterity requirement

## Actions

| Action   | Cost      | Rule                                                               |
| -------- | --------- | ------------------------------------------------------------------ |
| Move     | 1 AP      | Travel up to movement range through open orthogonal tiles          |
| Strike   | 1 AP      | Deal previewed damage to a valid target in range and line of sight |
| Skill    | 1 or 2 AP | Use a character ability; cost and effects are always explicit      |
| Interact | 1 AP      | Work on a marker from its tile or an adjacent tile                 |
| Guard    | 1 AP      | Gain one guard until the unit's next activation                    |
| Assist   | 1 AP      | Restore one vitality to an adjacent ally and clear restraint       |

Unused action points do not carry between activations. Most attacks allow movement before and after
because each action is independent. A small number of two-AP skills intentionally consume the
whole activation.

## Deterministic resolution

An attack is legal when range and line of sight permit it. There is no hit roll and no critical-hit
roll. Hovering or focusing a target shows exact vitality loss and conditions before acting.

`damage = max(0, power - armor - cover - guard)`

Armor is printed on the unit. Standing in cover reduces damage by one.
Guard contributes one and is consumed by the first damaging attack. Zero-damage attacks can still
apply a condition only when the skill explicitly says so.

Vitality usually ranges from four to eight. At zero, a person is incapacitated and a machine is
disabled. Incapacitated people remain on the map and may create rescue or detention objectives.

## Conditions

- **Marked:** the next strike against the unit gains one power, then clears Marked.
- **Restrained:** movement range becomes one; Assist or breaking the source clears it.
- **Braced:** cannot be displaced; clears at the next activation.
- **Jammed:** cannot use command, sensor, or lock skills for one activation.
- **Exposed:** armor becomes zero against the next strike, then clears.

No condition stacks with itself. Durations use activations, not ambiguous global time.

## Enemy intent

Every enemy declares its next action, target or area, path, and predicted result before it resolves.
Declarations occur at round start or when enemies first appear during a round. An
invalid intent falls back to Guard or a printed secondary action; enemies never select an unseen
replacement attack.

This is a contract, not merely interface polish. Enemy logic must remain simple enough to explain
on the board.

## Long Turn shifts

Some maps have one or two authored shift events at fixed round boundaries. The affected thresholds
and resulting connections are previewed for a full round. A shift may open or close paths, rotate
cover, or connect distant edge gates. It never changes a unit's identity, rewrites arbitrary
terrain, or requires simulated topology.

If a threshold closes on a unit, the preview identifies the safe adjacent tile where that unit will
be displaced. Objectives never become impossible because of a shift.

## Mission outcomes

Primary objectives include evacuation, repair, access, signalling, rescue, and
device shutdown. Every mission can end with opponents still standing. Optional rescues can bring allies to the ring or change how people find shelter.

The player loses if all deployed heroes are incapacitated, a named protected objective fails, or a
mission-specific round deadline expires. Restarting a mission has no campaign penalty.

## Deliberate exclusions

No hit percentages, initiative stat, inventory grid, consumable economy, loot rarity, elemental
matrix, destructible-everything simulation, reaction-fire web, height levels, fog of war, friendly
fire, or permanent death. Each would add tuning surfaces without strengthening this story.

## Playable rules

- Each ready hero activates once per round, alternating with enemies in displayed order. After
  the final hero, remaining enemies act before the next round begins. Ending early discards AP.
  The end preview runs those actions in order, including any threshold displacement and the
  round boundary. Hold progress is counted after the last attack of the round.
- A free action can remain legal at zero AP. Iven can use Already Gone after striking. Nera
  can use Quick Release for her first interaction of the activation.
- Walls block orthogonal movement and line of sight. Standing units block movement; fallen and
  surrendered units remain visible but can be crossed. Cover tiles reduce incoming damage by one.
  A brace carrier also gives that protection to adjacent allies. Guard never stacks.
- Enemy paths and targets are fixed when declared. Invalid plans become Guard without a replacement
  attack. Distant enemies can declare movement followed by Guard. Surveyors aim at a fixed tile;
  leaving that tile invalidates their shot. The displayed queue projects conditions in enemy order.
- Retrieval strikes apply Marked when they deal damage. Drone strikes apply Restrained and record
  the drone as their source. Assist, damage to that drone, disabling it, or moving beyond three
  tiles clears the tether. All crew members can Assist an adjacent standing ally for one vitality.
- Sela can invite an isolated human at two vitality or less to surrender within three visible tiles.
  Isolation means no standing ally within two tiles. Terms Spoken raises the threshold to three.
- Interact makes one progress. A standing partner on the marker or orthogonally adjacent
  raises that to two, even when the partner has already acted. Extra progress is capped at
  the remaining work. Service Codes can give two points solo at a Safekeeping lock device.
- Each lock engineer channels one pressure on its turn. One more arrives at round end until
  the first relay is finished in the works or Renn's lock is disabled in the finale.
  Each point of objective work removes one pressure. At eight pressure the mission fails.
- The kitchen switch counts a round if a standing worker is on it or orthogonally adjacent
  after all enemies act. Hold for two rounds to reach High Orchard, three to guide the
  ferries across. Workers can rotate, gaps preserve progress and extra workers cannot speed the call.
  Complete the other two links in either order, before or after the call. Victory requires all
  three objectives. A gap with too few rounds left to finish ends the mission.
- A deadline includes the last round. Optional work must finish before the primary victory
  condition. The prologue, orchard and epilogue are untimed.
- On maps with a scheduled shift the upper passage at (5,1) starts closed. The first shift opens it.
  The epilogue starts with this passage open.
- Closing thresholds move occupants to the first open adjacent tile in north/east/south/west order.
  A Braced occupant or lack of safe space keeps that threshold open. The alternate route still opens.
- Rewind restores the whole activation-start snapshot, including ensuing enemy actions. Its budget
  remains outside that snapshot.

Click or press Enter on a ready worker to activate them. During an activation, the board chooses
the legal default for the tile. An opponent is a strike target, a nearby unfinished marker is an
interaction target, and open ground is a movement target. A click commits the order previewed
on hover or keyboard focus. Right-click, Shift+F10, or the Tile actions control opens the orders
for a tile with their costs and effects. Tile actions also gives touch players a way to review
an order before acting. Inspect a unit by hovering or focusing its tile.

Action previews, contextual orders, and skill descriptions show costs, effects, and ranges.
The current maps are compact encounters for testing these rules; final campaign pacing is unmeasured.
