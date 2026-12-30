# Crowds and passers-by: specification

Status: draft, not built. Extends [spec.md](spec.md); terms are in [GLOSSARY.md](../GLOSSARY.md). All values are starting points, to be tuned by playing.

The first version answers one question: is it fun to hide in a moving crowd? It has blending in and looping routes, in one mission. Fleeing and witnesses come later.

## Terms

To add to the glossary when built.

- **Passer-by**: someone driven by the game who is neither specialist, guard nor ward, and only goes about. _Avoid_: civilian, NPC.
- **Crowd**: the passers-by of a mission who follow the same route.
- **Blended**: said of a specialist whom the passers-by around hide from the guards. _Avoid_: hidden, disguised.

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

## Passers-by

- A crowd follows a closed route, with stops, as a patrol does. Its members are spread along it with the gaps the mission gives, and a small offset to each side.
- They never react to anything in this version. A shot, a grenade or a charge does them no harm.
- A route must keep clear of restricted zones, fences and locked doors.
- The team sees them as it sees the map: always, without discovery.

A position depends only on the mission and on the time the world has run. Nothing is added to the state, the saves or what the host sends.

## Format

```json
"crowds": [
  { "route": [{ "level": 0, "x": 12, "y": 8, "wait": 4 }], "members": 8, "gap": 1.2 }
]
```

`crowds` is empty by default, so existing missions do not change and their recorded games replay identically.

## Interface

- Passers-by are drawn in plain clothes, with no cone and no mark, and clearly unlike guards at the widest zoom of a phone.
- A blended specialist has an icon on their portrait and a ring at their feet. This is what tells the player the rule holds: it must appear and vanish at once.
- A tap on a passer-by is a tap on the ground under them.
- No new button, no new key.

## Changes

- `rules.ts`: `CROWD = { around: 3, reach: 3, speed: 1.5 }`.
- `schema.ts`: `crowds`. `check.ts`: each route can be walked and keeps out of restricted zones.
- A new `world/crowd.ts`: positions from the time, and `isBlended`.
- `guardMind.ts`: `closestSeen` and `hearSteps` skip a blended specialist. Machines follow, since they use `closestSeen`.
- `specialist.ts` or `world.ts`: the walking speed of a blended specialist.
- Editor: routes of crowds, drawn like patrols, and part of the simulation.
- Rendering: two or three plain models per era, and their walk.

## Simulated player

A mission ships only once it is won ([ADR 0010](adr/0010-missions-are-proved-by-a-simulated-player.md)). This is the largest part of the work.

- `forecast.ts` keeps what guards see from each spot. It must also know when each spot is inside a crowd, which depends on time only, and treat it as safe then, except near an officer and from a guard in alert.
- Walking along with a crowd is a moving safe place: the planner must be able to follow one over several frames, at its pace.
- `rush.ts` needs no new step.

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

The prototype leaves out the officer, walls, levels and the rule in the world itself: its ways were not replayed in the game.

## The mission

[The box of sweets](box-of-sweets.md): Moscow, 1962, a market square and the streets around it, with the spy and the infiltrator. It can be won only by going from one crowd to another.

## Performance

At most 30 passers-by, on top of the target of 25 guards on a four-year-old mid-range phone at 30 frames per second. To measure with instanced models before building the mission.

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
