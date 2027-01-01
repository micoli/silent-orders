---
name: new-mission
description: Write new missions of the game from an idea, prove them with the simulated player and review them. Use when the user asks for new missions or scenarios, or to improve or re-prove one that has a definition.
---

# New mission

Every new scenario is an evolved one ([evolved missions](../../../docs/evolved-missions.md)): never deliver an original without its evolved version. The format needs both, so write the definition and its variant (`src/shared/mission/variants/<id>.json`) together, meet the "Events", "Cooperation" and "Proof" sections of that document, and prove the pair: the steps below for the original, then `npm run missions:variant -- <id>` for the evolved version.

A mission is written as a definition in `tools/missions/definitions`, never straight in `src/shared/mission/missions`. The format is in `tools/missions/README.md`.

## Steps

1. Choose what the others do not have: list the names, eras and objectives of the missions, and read two definitions of the same era and size. Every room type is in `tools/missions/rooms.ts`, every model and item in `src/shared/mission/catalog.ts`.
2. Start from the moves of the specialists, then add the obstacles each one answers ([mission production](../../../docs/mission-production.md)). Write the definition, with its names and briefing in French and English, each written for itself. Keep the briefing short: the French one times the opening shots, which must stay under 40 s (`src/game/intro.test.ts`).
   - Its `context` is a document of the time in both languages (letter, intercept, testimony), for the mood only: two to four paragraphs separated by an empty line, the first telling where it comes from. Use other voices and forms than the missions of the same era.
   - In 1943 and the Cold War, its `references` name one to three Wikipedia articles on a real event, place or practice close to the mission, or on a novel or film it nods to as long as another one is about real history, with a note in both languages of its own words: say honestly whether it inspired the mission or only shares its region or period. Check that each title exists and is not a disambiguation page, and check in the article whatever the note states.
   - Lay the buildings out differently from the usual block in the middle with a road below.
   - Give each guard something to watch: a door, a crossing, an objective. Two ways in are better than one.
   - Vary what watches: cameras on doors and corridors (not in 1943), drones over open ground (2020s and 2350), a vehicle on a road, with passengers who look aside or behind. A fixed camera or a slow drone right over an objective makes it impossible: leave a moment or a side without anyone. See "Vehicles, cameras and drones" in the README.
   - The `walkthrough` says who does what, not how to get there. `take` and `charge` count the objectives from 0; `stun`, `knife`, `uniform`, `hide`, `snipe`, `railgun` and `drown` count the guards from 0, followers included, then the crews of vehicles.
3. While writing, run `npm run missions:make -- --fast <id>` and fix what it names until it wins: it takes seconds. A long mission may need `SECONDS=300`.

   While tuning, stay on the quick runs (`--fast` for the original, `npm run missions:variant -- --quick <id>` for the variant: two games, no removal proof) and start a full proof only once the quick one wins. Play the original again only when its definition changed, not for a change of the variant alone. When the removal proof fails for one specialist, run that one alone (`npm run missions:variant -- --only=<specialist> <id>`), then one last full proof.

   Then run `npm run missions:make -- <id>`, with `--aim=<rank>` when a difficulty was asked for. It builds, plays, tunes a lost mission, plays it ten times and reviews it.
4. Read what it says, and `.playtest/<id>.json` for the details of each game:
   - A problem of the build: fix the definition.
   - Never won: the lines tell the step, what is watched, by which guards, vehicles, cameras or drones, and for how long at most nobody looks. Change those, or the way in, then run it again.
   - `tuned`: the definition was changed. Check that it still fits the idea.
   - `to improve`: fix what is dull or repeated. Say which remarks you leave, and why.
5. After three runs without a win, stop and tell the user what stands in the way.
6. Once all the missions asked for are won, run `npm run missions:rank` once, then the tests and the lint, which the CI runs too: `nice npx vitest run --maxWorkers=3`, then `npm run lint` (`npx biome format --write <files>` fixes the format).
7. Tell the user the rank, the score and the remarks left for each, and that the simulated player proves a mission possible, not fun: they should play it.

## In 2350

Read [the plan of the era](../../../docs/era-2350.md), and "2350" in the README for the format and the steps.

- Give the guards a `faction`. No existing work: no name, ship, faction, character or plot of a novel, series, film or game. `references` are not asked for.
- `airless` puts everything outside the rooms in the vacuum: a passage between a room and outside is an airlock, a door there is refused, and a tunnel needs one at each end. Without it, the mission is under a dome.
- The air (`air`, `airStations`) must leave a margin: a game is won only if nobody went under 25 %. Put the extraction where there is air.
- Drones are allowed, as in the 2020s, and see nothing under a roof. No vehicle is of this era.
- The walkthrough uses `railgun`, `hack`, `refill` and `breach`, and `railgun` counts guards as `snipe` does. The simulated player plays neither the pulse nor the hologram: give the mission another way that it can prove, and add a test in `src/playtest` which plays the other one by hand, as `greenhouse.test.ts` does.
- Teach in the mission only what it truly needs. A demonstration is for a training ground, not for a mission.

## Limits

- Make missions one after the other, and leave `WORKERS` at its default: more saturates the computer of the user.
- A short mission takes about a minute, more when it is tuned. A long one takes minutes a game: say so and ask first.
- Never run `playtest` without a name: it plays all the missions, for hours.
