# Crowds and passers-by: specification

Status: first version built; "Later" is not. Extends [spec.md](spec.md); terms are in [GLOSSARY.md](../GLOSSARY.md). All values are starting points, to be tuned by playing.

The first version answers one question: is it fun to hide in a moving crowd? It has blending in and looping routes, in one mission. Fleeing and witnesses come later.

The terms (passer-by, crowd, blended) are in the glossary.

## Blending in

A specialist is blended while all of these hold:

- at least 3 passers-by within 3 cells, on the same level, with no wall or fence in between;
- upright, standing or walking: neither running nor crawling;
- not carrying a body, with no weapon drawn and no ability under way;
- outside restricted zones, even in uniform.

Guards, cameras and drones do not notice a blended specialist, in either zone of their cone nor right beside them, and their steps are not heard. Detection already built up falls back as for anyone out of sight.

Two exceptions:

- A guard in **alert** is not fooled. A guard in **search** is: the crowd is a way to shake them off.
- An **officer** within 4 cells exposes a blended specialist in 2 s, with the same gauge as for the spy.

Passers-by hide nothing else: a body in their midst is found as usual, and they do not block sight or paths.

The crowd gives no access anywhere. Restricted zones stay the business of the spy.

### Pace

Passers-by walk at 1.5, a specialist at 2.4, who would leave them at once. A blended specialist therefore **walks at the pace of the crowd**. A run order is obeyed at full speed and gives them away. Someone who wants to walk fast leaves the crowd by running, or waits to be alone.

### Wards

Wards blend in as specialists do, among at least 3 passers-by, while upright, not running and outside restricted zones. The same guards, cameras and drones miss them, and their steps are not heard. Two differences:

- A ward has no gauge of exposure: an **officer** within 4 cells notices them at once.
- A ward walking among passers-by keeps their own pace. Their escort, once blended, walks at the pace of the crowd.

## Passers-by

- A crowd follows a closed route, with stops. It walks straight from stop to stop, as a vehicle drives, on one level. Its members follow the first one, `gap` cells apart along the route, a quarter of a cell to each side, and all stop when the first one does.
- They never react to anything in this version. A shot, a grenade or a charge does them no harm.
- A route must keep clear of restricted zones, fences and locked doors.
- The team sees them as it sees the map: always, without discovery.

A position depends only on the mission and on the time the world has run. Nothing is added to the state, the saves or what the host sends.

## Strolling couples and families

Couples wander a closed route for the realism: each has a speed, pauses and a way of walking of its own (`world/strollers.ts`). They hide a specialist as passers-by do, and count one each among the 3 needed, so a couple alone is not enough. A family, `families: [1, 2]` giving the children of each, is 3 or 4 and hides someone by itself. Children are adult models drawn smaller. They are not part of the limit of 30 passers-by, and the editor cannot draw their routes.

```json
"strollers": [{ "route": [{ "level": 0, "x": 14, "y": 57 }, { "level": 0, "x": 56, "y": 57, "wait": 7 }], "couples": 2 }]
```

## Format

```json
"crowds": [
  { "route": [{ "level": 0, "x": 12, "y": 8, "wait": 4 }, { "level": 0, "x": 30, "y": 8 }], "members": 8, "gap": 1.2 }
]
```

A mission without `crowds` has none, so existing missions do not change and their recorded games replay identically. A route has two stops at least and is longer than `members × gap`; a mission has 30 passers-by at most.

## Interface

- Passers-by are drawn in plain clothes, with no cone and no mark, and clearly unlike guards at the widest zoom of a phone.
- A blended specialist has an icon on their portrait and a ring at their feet. This is what tells the player the rule holds: it must appear and vanish at once.
- A tap on a passer-by is a tap on the ground under them.
- No new button, no new key.

## Changes

- `rules.ts`: `CROWD = { around: 3, reach: 3, speed: 1.5 }`.
- `schema.ts`: `crowds`. `check.ts`: each route can be walked and keeps out of restricted zones.
- `world/crowd.ts`: positions from the time, and `isBlended`.
- `guardMind.ts`: guards and machines do not see a blended specialist, and their steps are not heard. `world.ts`: they walk at the pace of the crowd.
- Editor: a tool for crowds, their routes drawn like patrols, the passers-by at the time shown.
- Rendering: three plain models per era (`passers.ts`), instanced, and their walk. A blue ring and badge mark who is blended.

## Simulated player

A mission ships only once it is won ([ADR 0010](adr/0010-missions-are-proved-by-a-simulated-player.md)).

- `forecast.ts`: a spot among passers-by is safe, except near an officer. A careful player counts on it half a cell closer and a quarter of a second longer on each side than the rules ask.
- `planner.ts`: walks at the pace of the crowd where it is covered. What no crowd covers (a `Phase` which `lasts`) waits for nobody to look. It reuses no way already found, since the passers-by move on.
- `player.ts`: among passers-by, a `go` only asks its goal to stay safe for 2 s.

**Settled by a prototype** (`node prototypes/crowds/run.mjs`): the planner finds its way by moments of cover alone, so no `follow` step is needed. It only takes the cover to be merged into the intervals of `safeAt`. On a 24 × 16 square watched by four sentries, for 12 departure times:

| Crowds | Ways found | Time taken |
|---|---|---|
| None | 0 | |
| One, all the way | 12 | 13 to 31 s |
| Two, to change at the centre | 12 | 13 to 20 s |
| Two of 4 members instead of 8 | 0 | |
| Two, 3 cells apart | 12 | 13 to 22 s |

- Crowds a few cells apart still hand over, since the cover reaches 3 cells beyond them. A mission that must separate them needs a wider gap.
- The way is exposed for up to 0.5 s, the time a near zone takes to notice someone. The planner must check cover while moving, or keep a spare margin around it.
- 4 members with a gap of 1.2 never make a cover that holds: density matters more than the number of crowds.

The prototype left out the officer, walls, levels and the rule in the world itself. `src/playtest/crowds.test.ts` now replays such a crossing in the game.

## The mission

[The box of sweets](box-of-sweets.md): Moscow, 1962, a market square and the streets around it, with the spy and the infiltrator. It can be won only by going from one crowd to another.

## Performance

At most 30 passers-by, on top of the target of 25 guards on a four-year-old mid-range phone at 30 frames per second. They are drawn instanced. **Not measured on a phone yet.**

## Accepted when

- A specialist walking among 3 passers-by crosses the near zone of a sentry unnoticed; with 2, they are detected.
- Running, crawling or carrying a body among them gives them away.
- A guard in alert still sees them; one in search loses them.
- An officer at 3 cells exposes them after 2 s.
- A walk order in a crowd goes at 1.5 cells a second.
- A save loaded later shows every passer-by where they were.
- A mission without `crowds` behaves as before, and all recorded games replay.

## Later

- Fleeing at a shot or an explosion, which removes the cover.
- A passer-by who witnesses a knife or finds a body cries out.
- A passer-by killed fails the mission.
- The talk of the spy gathers passers-by as well as guards.

## Open questions

1. Is slowing to the pace of the crowd understandable, or should it be an action of its own ("follow")? Assumed: automatic.
2. Should the diver out of water and the marksman with their rifle blend like the others? Assumed: yes.
3. Should a tied or downed specialist among passers-by stay noticed? Assumed: yes, only the upright are blended.
