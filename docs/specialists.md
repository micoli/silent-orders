# The marksman, the technician and the diver: specification

Status: built, except the boats of the diver (step 2) and what is listed under Later. Extends [spec.md](spec.md); terms are in [GLOSSARY.md](../GLOSSARY.md). All values are starting points, to be tuned by playing.

## What changed while building

- `drown` reaches 1.5 cells and takes 0.5 s: a guard passing by was already out of reach before a full second. Once in the water, the diver follows the guard without leaving it.
- Whether the diver is in the water is kept in the state (`wet`), since a posture depends on it everywhere.
- A drowned guard leaves the world at once, instead of staying as a hidden body.
- A guard hearing a noise over wide water still looks at it from where they stand, as before. They go to the closest bank only for someone they saw.
- The voices are three of the guards' ones, saying English words: the others need files that are not in the container.
- The simulated player does not dive. Its missions can be won from the surface, more easily by diving.

## Where we started from

All three were already in `SPECIALISTS`, with a name in both languages, an editor colour and a model for each era. None had an ability of their own: in a team, they could only walk, take, heal, revive and fire a pistol. They had no voice either.

What the 126 missions contain decides what each one needs:

| Element | Missions | For |
|---|---|---|
| Alarms | 126 | Technician: useful at once |
| Water | 39 | Diver: the maps exist, but nobody can enter water |
| Cameras, drones, patrol vehicles | 0 | The rules exist, no mission uses them yet |
| Locked doors | none in the format | Technician: to be added |

## Principles

- Each solves a problem the others cannot: the marksman **distance**, the technician **devices**, the diver **water**.
- At most two new buttons each, so that the action bar still fits a phone.
- No existing mission changes. Their teams stay as they are, and their recorded games must replay identically.
- The same rules in all eras; only the equipment drawn changes. 2350 later replaced `snipe` and `disable`, and gave the diver open space: see [spec.md](spec.md#the-era-of-2350).

| Who | Ability | Key | On | Reach | Time | Supply | Asks to confirm |
|---|---|---|---|---|---|---|---|
| Marksman | `snipe` | `i` | guard, camera, drone | 24, in sight | 1.5 s | 4 cartridges | yes |
| Marksman | keen eye | none | always on | 28 | | | |
| Technician | `disable` | `o` | alarm, camera, lock | arm | 3 s | | no |
| Diver | swim, dive | crawl key | water | | | 15 s of air | no |
| Diver | `drown` | `j` | guard near the bank | 1.5 | 0.5 s | | yes |
| Everyone | `board` | `m` | boat | arm | 0.5 s | | no |

No letter is free any more, `m` having gone to looting: any further ability has to share a key, as gagging does with tying up.

## Marksman

Removes one guard from far away, a few times per mission. The question for the player is which guards are worth a cartridge.

### `snipe`

- Kills in one shot (100 damage): sentry, patroller, officer, or someone aboard a vehicle. Without its driver a vehicle stops. Destroys a camera or a drone.
- Works on a guard in any state, including alert.
- **Never makes the marksman walk.** Only guards in reach and in their own line of sight can be chosen. The pistol walks towards its target; over 24 cells that would lead them into the open.
- If the target goes out of sight or reach while they aim, the order is dropped and no cartridge is spent.
- Can be done lying down. When low cover is in the way, they stand up for the shot and lie down again, as for the pistol.
- Noise: 10 cells around the marksman, against 15 for the pistol. Guards who hear it go to look where it came from, not where the victim fell.
- The body stays, and alerts whoever sees it. It counts as a kill, so the "no death" medal is lost.

### Keen eye

The marksman discovers guards within 28 cells instead of 16, still only with a line of sight. The whole team sees them, as for any discovery.

### Balance

- Four cartridges by default; a mission can give fewer or more through `supplies.cartridges`.
- No silent takedown at arm's length and no way to hide a body: alone, the marksman leaves traces.
- To watch when playing: if emptying the rifle first is always the best opening, lower the cartridges before the reach.

### Changes

- `rules.ts`: `RIFLE = { damage: 100, reach: 24, sight: 28 }`, `NOISE.rifle = 10`, `SUPPLIES.cartridges = 4`.
- `schema.ts`: `cartridges` in `supplies`. The editor lists supplies from `SUPPLIES`, so its field appears by itself.
- `orders.ts`: `candidatesFor` keeps only targets already in reach for `snipe`, which also drops the order when one is lost.
- `World.look`: a discovery range for each specialist instead of `TEAM_SIGHT` for all.

### Accepted when

- A calm guard 20 cells away in the open dies after 1.5 s, and one cartridge is gone.
- A guard behind a wall, or 25 cells away, cannot be chosen, and the marksman does not move.
- A target that disappears after 1 s costs nothing.
- A guard 9 cells from the marksman goes to look; one 11 cells away does not.
- A guard 25 cells away in the open is discovered by the marksman and not by the infiltrator.

## Technician

Turns off what protects a place, without harming anyone.

### `disable`

One button for three kinds of device, circled when it is selected. The technician walks there, stays beside it for 3 s, and makes no noise. It cannot be undone.

**Alarm**
- It no longer rings. Guards do not know: one who runs to it loses the time of the trip and finds out on arrival.
- From then on all guards know this one is dead. That guard runs to the next working alarm within reach, or else starts searching.
- With every alarm dead, no guard can call reinforcements. Cameras and drones still can: they ring by themselves.
- It does not count as an alarm, so it helps with a "no alarm" objective.

**Camera**
- It stops seeing, for good. Guards do not notice.
- It must be reached from the side, outside its sweep, or while it looks away.
- Drones are out of reach: they are shot.

**Lock**
- A new kind of door, `locked: true` in the format. It is shut for **everyone, guards included**, and hides what is behind, except in a fence.
- Once unlocked it is an ordinary opening, for guards too.
- Guards have no keys on purpose: paths stay the same for all, and opening a door works like cutting a fence.

### Balance

- No defence but the pistol: they need someone to open the way.
- A locked door must be a shortcut or a second way in, or the technician is only a key. An objective reachable only through a lock should be the exception.

### Changes

- `schema.ts`: `locked` on doors, false by default.
- `compile.ts`: a `door` barrier for each locked door, a list of locks, and `withUnlocked`, the counterpart of `withCut`.
- `commands.ts`: targets `{ alarm }` and `{ lock }`, and `device` as a new `on`. A camera stays a `{ guard }` target.
- `World`: `unlocked` and `deadAlarms` (with whether guards know) in the state, empty when an older save has none. `adopt` rebuilds the map from the cuts **and** the locks.
- `guardMind.ts`: `runToAlarm` skips the alarms known to be dead; `chase` handles the arrival at a dead one.
- `check.ts`: for a team with a technician, locked doors count as open, as fences do with a sapper. Patrols must work with the doors locked.
- Editor: a "locked" box on a door. Rendering: a shut and an open door leaf, a dead alarm and a dead camera.

### Accepted when

- A guard in alert runs to a disabled alarm, nothing rings, and they go on to the next one.
- With all alarms disabled, no reinforcements come after a guard's alert.
- A disabled camera notices nobody.
- Nobody, team or guard, crosses or sees through a locked door in a wall; both do once it is unlocked.
- Unlocked doors and dead alarms survive a save, a load and a change of host.

### Later

- **Driving.** Paths are made for people, not for something two cells wide, and a noisy vehicle gains little among guards on foot. To be reconsidered after boats, which share its boarding.
- **Cutting the power** at a `fuse-box`, already drawn in 49 missions: guards of a zone would only see near for a while, until one of them repairs it. The best candidate for a second ability if the first feels thin.

## Diver

Uses water as a way in, and later takes the team across. Built in two steps, each playable.

### Step 1: swimming

- Only the diver enters water. A walk order to it, or beyond it, is enough; there is no button.
- They get in and out anywhere along the bank, unless a wall, a fence or furniture stands there. A fence drawn across water stops them, which lets an author close a river; a sapper can cut it from the bank.

| In the water | Speed | Noticed |
|---|---|---|
| At the surface | 1.6 | As someone crawling: near zone only, and no steps are heard |
| Under water | 1.2 | By nobody |

- The crawl button dives and surfaces. Air lasts 15 s and comes back in 5 s at the surface. Out of air, the diver surfaces by themself, wherever they are. A ring on the portrait shows what is left.
- Running does nothing in the water. The only abilities there are `drown`, and `take` at the surface.
- Hurt to zero in the water, they go down on the closest bank, where a teammate can revive them.

**`drown`**
- From the water, on a guard on foot within 1.5 cells, who is not in alert. Same conditions as the knife.
- Silent, and leaves **no body**: nothing to find, carry or strip. It counts as a kill.
- It works from under water, which is the point: approach unseen, wait for the patrol to come by, pull.

**Guards and water**
- Guards never swim. One who loses the diver searches the closest bank.
- This needs a fix: guards look for a free place within 1.5 cells of their target, and would stand still in front of a wide river. They need the closest bank, at any distance.

### Step 2: boats

- A mission places boats that can be used: `boats: [{ model, at, facing }]`, with `boat` or `sampan` (4 places each). Those already drawn as furniture stay decoration.
- Anyone boards or leaves with the boat at most 1.2 cells from the bank. **Only the diver moves it**, by a walk order: to water, it goes there; to land, it goes to the closest bank and the diver gets out.
- Speed 2, silent. People aboard are noticed as if on foot, or as crawling if they lie down. A disguise still works.
- Someone carrying a body can board with it. No other ability works aboard, except the pistol.
- Guards ignore an empty boat.

### Balance

- On dry land the diver only has the pistol: a mission should give them water that leads somewhere.
- Air must not cross the widest water at once: 15 s under water is 18 cells.

### Changes

- `compile.ts`: next to `free`, a `swim` grid where water is allowed, and in step 2 a `float` grid with room for a hull.
- `path.ts`: `findPath` takes what the walker can do, `{ climbs, swims }`, instead of the `climbs` flag. Water costs more, in proportion to its speed. A path is never straightened from land into water, since both speeds differ.
- `specialist.ts`: `wet` and `air`, dry and full when an older save has none. `crawling` in the water means under water.
- `guardMind.ts`: `closestSeen` ignores a diver under water; the closest bank replaces `nearestFree` for a target in water.
- `check.ts`: reach is worked out with what each specialist can do. In step 2, a teammate can cross with a boat when the diver can reach it.
- Rendering: swimming and diving poses, ripples at the surface, and bubbles which only the players see.

The two grids are explained in [ADR 0013](adr/0013-swimmers-have-a-grid-of-their-own.md).

### Accepted when

- The diver crosses a river; the infiltrator, sent to the same place, takes the bridge or refuses.
- A guard 8 cells away sees them standing on the bank, not swimming; at 4 cells, sees them swim but not dive.
- After 15 s under water they surface, and can be seen.
- A drowned guard alerts nobody who walks by.
- A guard in alert who loses them in a wide river searches the bank, then calms down.
- Step 2: three specialists cross with the diver and all reach the extraction. Without the diver, the boat does not move.

## For all three

### Simulated player

A mission ships only once it is won by the simulated player ([ADR 0010](adr/0010-missions-are-proved-by-a-simulated-player.md)), so each ability needs a step in the walkthrough:

| Step | How it is played |
|---|---|
| `{ "who": "marksman", "snipe": 3 }` | Finds a safe place that sees guard 3 for the time of the shot, with no other guard within earshot |
| `{ "who": "technician", "disable": { "alarm": 0 } }` | Like `cut`; also `{ "lock": 0 }` and `{ "camera": 0 }` |
| `{ "who": "diver", "drown": 2 }` | Like `knife`, from the water |
| `{ "who": "diver", "row": [12, 30] }` | Step 2: waits for the team to board, then crosses |

- `rush.ts` must know the new steps too: it ignores those it does not know, and the check against rushing would then prove nothing.
- The simulated player swims but never dives. This keeps its search small, and a mission won without diving is only easier for a person.
- The forecast keeps what guards see from each place for a whole mission, since cutting a fence hides nothing. Unlocking a door changes it: the forecast must then use the new map.

### Interface and sound

- An icon, a name in French and English, and a key for each ability; a line to aim at a device and one for a boat.
- A voice and six kinds of reply for each specialist in `src/sound/lines.json`, then `npm run sounds`.
- New sounds: rifle, tool on metal, lock, splash, oars. They change nothing for guards ([ADR 0012](adr/0012-sounds-are-told-from-the-state.md)).
- What the state gains (`unlocked`, `deadAlarms`, `air`, boats) goes through `lighten` to the other players.

### Missions

For each specialist, three new missions, one per era, in which they are needed. No existing mission is changed at first.

Built: `vistula-bridge`, `opera-square` and `mountain-relay` for the marksman, `three-bells`, `closed-wing` and `freeport` for the technician, `brest-jetty`, `lake-villa` and `oil-terminal` for the diver.

| Who | Ideas |
|---|---|
| Marksman | A bridge between two watchtowers; a square seen from a roof; a dam in the open |
| Technician | A bank with cameras; a laboratory with locked wings; a barracks with three alarms |
| Diver | A harbour at night; a villa on a lake; an oil terminal, later with boats |

## Order

Each step ends with its tests, its missions proved, and a game played on a phone.

1. **Marksman**: a variant of an ability that exists, no change to the maps.
2. **Technician**: a small addition to the format and to the way guards use alarms.
3. **Diver, swimming**: changes the paths, which everything relies on.
4. **Diver, boats**: only if swimming proves fun.

## Decided

Each was built as assumed, and can still be changed.

1. Is a drowned guard dead, or could they come back stunned on the bank, to keep the "no death" medal within reach? Assumed: dead.
2. Do guards open locked doors? Assumed: no. Otherwise they need paths of their own, and doors that open and shut.
3. Is driving given up for now? Assumed: yes, although the glossary says the technician handles vehicles.
