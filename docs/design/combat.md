# Combat

## Format

- Authored square-grid maps, twelve by nine or sixteen by ten, viewed from an oblique top-down angle
- Four deployed heroes from a fixed roster of five
- Alternating individual activations; the player chooses the next ready hero, then the enemy side
  resolves one declared intent
- Two action points per unit activation
- Target six to nine rounds on Standard and twenty to thirty-five minutes per combat mission
- Keyboard, mouse, and touch-capable controls; no timing or dexterity requirement

## Actions

| Action   | Cost      | Rule                                                             |
| -------- | --------- | ---------------------------------------------------------------- |
| Move     | 1 AP      | Travel up to movement range through open orthogonal tiles        |
| Strike   | 1 AP      | Deal previewed damage in range and line of sight, once each turn |
| Skill    | 1 or 2 AP | Use a character ability; cost and effects are always explicit    |
| Interact | 1 AP      | Work on a marker from its tile or an adjacent tile               |
| Guard    | 1 AP      | Gain one guard until the unit's next activation                  |
| Assist   | 1 AP      | Restore one vitality to an adjacent ally and clear restraint     |

Unused action points do not carry between activations. Each worker attacks once per activation, so
the other action goes to moving, working or taking cover. A small number of two-AP skills intentionally consume the
whole activation.

## Deterministic resolution

An attack is legal when range and line of sight permit it. There is no hit roll and no critical-hit
roll. Hovering or focusing a target shows exact vitality loss and conditions before acting.

`damage = max(0, power - armor - cover - guard)`

Armor is printed on the unit. Standing in cover reduces damage by one.
Guard contributes one and is consumed by the first damaging attack. Zero-damage attacks can still
apply a condition only when the skill explicitly says so.

Vitality usually ranges from four to eight. At zero, a person is incapacitated and a machine is
disabled. Incapacitated people remain on the map.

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

## Objectives

Tactical missions combine five objective types. Mission-specific exceptions are listed in
[levels](levels.md).

| Type    | How the crew completes it                                   | How enemies fight it                           |
| ------- | ----------------------------------------------------------- | ---------------------------------------------- |
| Defeat  | Incapacitate, disable or force surrender from named targets | Shield, reposition and support them            |
| Breach  | Spend actions working on a marker                           | Stand on or beside it to block all work        |
| Hold    | End rounds with a worker in the zone and no enemy there     | Enter the zone to stop the count               |
| Protect | Keep an object above zero integrity for the stated rounds   | Declare Sabotage beside it for one integrity   |
| Escort  | Bring a person or vehicle to its exit                       | Board it for one integrity or stand in its way |

### Rules that keep the fight going

- **Contested ground.** A standing enemy on or orthogonally beside a marker blocks work and hold
  progress. Shoot, displace, jam or talk them down. A jammed enemy does not contest.
- **Objective hunters.** Each encounter assigns enemies to attack the crew or go for an objective.
  The assignment is visible with their intent.
- **Alarms.** Progress on an objective calls its authored wave. The last primary objective left
  always calls the final wave. Its units and entry tiles
  appear immediately and arrive at the start of the next round. Player progress sets the pace.
- **Patrols.** A round that ends with no new progress on a primary objective calls one officer, who
  arrives with the next wave timing. Only one patrol travels at a time. The panel warns before the
  round ends. Regaining lost ground does not count as new progress.
- **No empty board.** If nobody hostile is standing or announced, the lowest-numbered unfinished
  Breach completes at once and sounds its alarm. A Hold or Protect calls its next wave. An Escort
  reaches its exit. The final primary objective never completes this way before its last wave has
  been fought. If the board empties first, that wave is called at once.
- **Enemy clocks.** Pressure rises only through an enemy's declared action. Stop that enemy to stop
  the clock.
- **Shields.** A named target can be protected until other objectives are done. Skills that take
  someone out at once deal three vitality to a named target.
- **Lost ground.** A caught anchor that loses its integrity must be caught again.
- **A loud finish.** The last primary objective completes with a wave arriving or enemies on the board.

Working early advances the mission while more enemies are standing. Clearing first is safer now and
brings the next wave without the tempo gained by working. Good play mixes the two.

The player loses if the whole deployed crew is incapacitated, a protected object reaches zero
integrity or pressure reaches its limit. Restarting has no campaign penalty. Optional
objectives use the same types and must be fought for during the mission.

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
  the remaining work. Service Codes can give two points solo at the relays in
  A Safe Shape.
- Each lock engineer channels one pressure on its turn. Each point of objective work removes one.
  The limit is ten on Story, eight on Standard and six on Exacting. Jamming or defeating an engineer stops that engineer's pressure.
- Hold progress is checked after all enemies act. Workers can rotate, gaps preserve progress and
  extra workers do not speed the count.
- On maps with a scheduled shift the upper passage starts closed. The first shift opens it. It is at
  (6,1) in A Safe Shape, (7,1) in Homeomorph and (5,1) elsewhere.
- On the walks, a closing street always moves its occupant to the near bank.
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
The two walks use timed crossings or street plates. See [levels](levels.md).
