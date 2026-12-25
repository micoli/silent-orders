# Silent Orders: specification

Real-time infiltration in the browser, in the spirit of the Commandos series, with an original name, characters and missions. One to six players lead a team of specialists. No game server: the host's browser runs the game. Terms are in [GLOSSARY.md](../GLOSSARY.md), structural decisions in [adr](adr).

## Principles

- Hand-made missions of 15 to 25 minutes, solved by observation and timing.
- The same mission is played alone or together ([ADR 0003](adr/0003-players-share-the-specialists.md)).
- One set of rules for all eras; an era changes the equipment and adds a few threats. The Cold War comes first, then 1943 and the 2020s.
- Playable on computers, tablets and phones from the first version ([ADR 0005](adr/0005-phones-from-the-first-version.md)).

## First version

One Cold War mission, three specialists (infiltrator, spy, sapper), two levels, one to three players.

Out of scope: the marksman, the diver, the technician, water, vehicles, dogs, searchlights, microphones, the other eras, escorting, progression, sharing missions between players.

## Specialists

| Who | Abilities |
|---|---|
| Everyone | Walk, run (noisy), crawl, pick up, heal, revive, fire a pistol (noisy, weak) |
| Infiltrator | Knife (silent, lethal), stun (90 s), carry and hide a body, climb marked walls |
| Spy | Take the uniform of a body, hold a guard's attention by talking, make a guard look elsewhere |
| Sapper | Cut a fence, set a trap that silently takes down the guard who steps on it, set a timed charge, throw a grenade |

A specialist out of health is down for 60 s, during which a teammate can revive them. Past that they die and the mission fails.

### Disguise

A uniform opens the restricted zones of its rank. The spy is exposed by an officer at short range, or by any guard who sees them carry a body, hold a weapon or enter a zone the uniform does not allow. Once exposed, the spy loses the uniform and must find another.

## Guards

Three kinds: sentry, patroller, officer.

| State | Entered when | Behaviour |
|---|---|---|
| Calm | Start, or a search that finds nothing | Holds the post or follows the patrol |
| Suspicion | Noise, partial detection | Goes to look |
| Alert | Full detection, body found | Fights, or runs to an alarm |
| Search | Target lost | Looks around the last known position |

A guard who reaches an alarm calls reinforcements. The near zone of a vision cone notices anyone; the far zone only a standing specialist. Vision cones are shown by default and can be hidden with a button; a long press on a guard shows only that guard's. While the selected specialist crawls, a cone shows only what still threatens them: the near zone, cut by low cover.

The extraction is sealed while a guard is in alert or search.

## Starting values

Kept in a single rules file and tuned by playing.

| Value | Setting |
|---|---|
| Vision cone | 6 cells near, 12 far, 70° |
| Full detection | 0.5 s near, 2 s far |
| Search | 30 s |
| Noise, run / pistol | 5 / 15 cells |
| Officer exposing the spy | 4 cells, 2 s |

## Playing together

- The team shares everything it sees. The map is known from the start; guards out of sight show only their last known position.
- A specialist can be handed over during the mission, and taken over when its player disconnects.
- A plan holds one prepared action per specialist, all launched together by any player. It works the same alone or together.
- Time never stops or slows when several players are in the mission. Alone, the game can be paused, and slows to 30% while aiming.
- Quick save is free. Any player can save; loading needs a majority of the players, so both when they are two.

## Controls

| Action | Touch |
|---|---|
| Walk / run | Tap / double tap the ground |
| Select a specialist | Tap them or their portrait |
| Use an ability | Tap it, then its target; the range is previewed, and noisy or lethal actions ask to confirm |
| Move the view | Drag with one finger |
| Zoom, rotate by quarter turns | Two fingers |
| Show only one vision cone | Long press on a guard |
| Show or hide all cones | Button |
| Take a ladder or stairs | Tap its end |
| View another level | Buttons; the view follows the selected specialist when they change level |
| Show what the selected specialist sees | Button |

The mouse does the same, with keyboard shortcuts on top. Touch targets are at least 44 px and snap to the closest valid target. Phones work in both orientations, landscape recommended, down to 375 × 667; in portrait, portraits and abilities sit at the bottom.

## Rendering

Low-poly 3D from an isometric camera. Levels above the one in view turn transparent, and the walls of the level in view are cut low.

## Missions

Format: [ADR 0004](adr/0004-a-mission-format-of-its-own.md). Objectives combine four bricks: take an item, destroy a target, reach a zone, extract the team. Secondary objectives are optional.

The debrief shows time, alarms, guards taken down and saves, with three medals: fast, ghost, no death. Nothing is unlocked.

### Pilot mission: listening post, Harz, 1974

Steal the tapes, sabotage the antenna, extract. A fenced yard, a two-level building and a watchtower. Secondary objective: no alarm.

## Editor

Copied from Heist City and kept as a computer tool. In order:

1. Levels, ladders and stairs, outdoor ground, fences.
2. Guards and patrols: waypoints, stops, facing.
3. Patrol simulation with a timeline and a heat map of the watched areas.
4. Play from here, on the computer or on a phone through a QR code on the local network.
5. Objectives, zones, redo, multiple selection, copy and paste.

The mission check guarantees that every objective can be reached with the team's abilities, every patrol can be walked and the extraction is accessible. It does not prove that a mission can be done unseen.

## Technique

- TypeScript, React, Three.js, Vite, Vitest, Biome; `@micoli/p2p-game` for the network. Published on GitHub Pages, in French and English, under the MIT licence.
- Rules are pure TypeScript, tested without a browser. No rule in the interface or the rendering.
- The host holds the only authoritative world, simulated at 20 Hz, which can be saved and restored for host migration.
- `@micoli/p2p-game` keeps one saved game per code: save slots have to be added.
- Sight is exact in three dimensions and paths stay on a grid ([ADR 0006](adr/0006-exact-sight-and-paths-on-a-grid.md)). Paths use A* across levels, replacing the full grid search of Heist City.
- A phone can host. A computer is preferred as successor, and the screen stays on during a mission. Alone, leaving the app pauses and saves.
- Target: 30 frames per second on a four-year-old mid-range phone, 60 on a computer, with 25 guards on a map of 80 × 60 cells.

## Steps

Each step is playable and checked on a phone.

1. Throwaway prototype: one specialist, two guards, a flat map, touch and mouse.
2. Base: mission format, levels, paths, sight.
3. Guards: patrols, states, noise, bodies, alarms.
4. Editor, points 1 to 4.
5. The three specialists, plans, saves.
6. Playing together: sharing specialists, host migration.
7. Pilot mission with editor point 5, debrief, medals.

Step 1 is done: the prototype, kept on the branch `prototype/stealth-touch`, was approved on 2026-12-25, which settles the controls above. Two of its answers changed this document: cones shown for all guards, and the sealed extraction.

Step 2 is built: mission format and check, levels, paths, sight, and a two-level training yard played with three specialists, without guards or abilities.

Step 3 is built on the same yard, now guarded: patrols alone or in a group, the four states, noise, bodies, alarms and reinforcements, health, and the infiltrator's knife, stun and carrying, brought forward from step 5 because bodies need them. Officers patrol like any guard until the spy has a disguise to see through. Measured with 25 guards on 80 × 60 cells: a frame with all cones takes 2 ms, 5 ms at the 95th percentile, on a recent computer, and the cones stay readable at the widest zoom of a phone. A real phone is still to be measured.
