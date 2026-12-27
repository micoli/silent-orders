# Mission tools

They write missions from definitions, play them with the simulated player of [ADR 0010](../../docs/adr/0010-missions-are-proved-by-a-simulated-player.md) and rank them. Games are played two at a time, at a low priority; `WORKERS=4` plays more at once.

| Command                           | Does                                                                                                                                                                                                        |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run missions:make -- bank`   | All of the below but the ranking: builds, plays twice, tunes when lost, plays in full and reviews. `--aim=40` tells when it ranks far from the 40th, `--no-tune` leaves the definition alone                |
| `npm run missions:build -- bank`  | Turns `definitions/bank.json` into the mission and its walkthrough. Refuses a mission with a problem, or won by rushing                                                                                     |
| `npm run playtest -- bank`        | Plays 4 steady and 6 sloppy games, keeps a won one in `src/playtest/solutions` and the results in `stats.json`. `--quick` plays 2 steady games only, and keeps the score of an earlier full measure         |
| `npm run missions:tune -- bank`   | When the player cannot win: moves, turns or delays the guards, cameras, drones and vehicles in the way or adds cover, then leaves some out or tries other ways out, and writes what works in the definition |
| `npm run missions:review -- bank` | Without playing: guards, vehicles, cameras and drones that watch nothing of use, objectives nobody watches, closed rooms, and what looks like other missions                                                |
| `npm run missions:rank`           | Sets ranks and fast times from `stats.json`, and writes the table of `docs/playtest.md`                                                                                                                     |

Without a name, `missions:build`, `playtest` and `missions:review` take every mission: hours for `playtest`. The long missions take minutes a game.

For a new mission: write its definition, make, rank, then `npm test`. The skill `new-mission` does it from an idea. Building again overwrites what the editor changed in a mission. The first twenty missions and the training yard have no definition: they are only edited by hand, or in the editor.

## When a mission is lost

`playtest` and `missions:make` tell why, and write the details of each game in `.playtest/bank.json`, which is not committed. The [diagnosis](../../src/playtest/diagnosis.ts) is worked out from the calm patrols and the most direct way to the step that failed: which parts of it are watched, by which guards and how much of the time, and the longest time nobody looks. Guards, vehicles, cameras and drones are numbered from 0, each in their own list, as in the definition: `camera 1`. The player may have tried other ways, which it does not tell.

## Definitions

A definition is plain JSON, checked by [definition.ts](definition.ts). It has the fields of a mission, as in [schema.ts](../../src/shared/mission/schema.ts), without `format`, `rank` and `par`, which the tools set, and with these differences:

| Field                      | Holds                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `levels[].rooms[].type`    | Furnishes the room and gives its floor, unless `floor` is there: see [rooms.ts](rooms.ts)                                       |
| `levels[].walls`, `fences` | `{ "from": [x, y], "to": [x, y] }`, or `{ "ring": { "x", "y", "width", "height" } }` for the four sides of a rectangle          |
| `levels[].surfaces`        | As in a mission, but what is laid over water after it opens a way through                                                       |
| `levels[].furniture`       | What is put by hand, on top of what the room types bring                                                                        |
| `levels[].scatter`         | `{ "model": "palm", "count": 14 }`, scattered around                                                                            |
| `walkthrough`              | The idea of the simulated player, as in [walkthrough.ts](../../src/playtest/walkthrough.ts): `{ "who": "sapper", "charge": 1 }` |
| `quiet`                    | `false` leaves out the optional objective of ringing no alarm                                                                   |
| `narration`                | `["fr"]` to read the briefing and the context aloud in French only; both languages without it                                   |
| `references`               | `[{ "article": { "fr": "…", "en": "…" }, "note": { "fr": "…", "en": "…" } }]`, exact Wikipedia titles, one language at least    |
| `salt`                     | Another number, another scattering                                                                                              |

Starts, stops, alarm boxes and ends of links move to the closest free place when something is in the way.

### Intonation

In `briefing` and `context`, `[Whispering, afraid.]` tells the voice how to read what follows, to the end of the line or the next marker; `[]` goes back to the usual voice. Written in English in both languages, it is neither displayed nor read aloud. The cloned French voice follows no instruction, so a built-in speaker reads the marked passages: keep them for the words of someone else, such as a dialogue. The 0.6B model does not follow every instruction.

### Vehicles, cameras and drones

```json
"vehicles": [{ "model": "jeep", "patrol": [{ "level": 0, "x": 5, "y": 18 }, { "level": 0, "x": 35, "y": 18, "wait": 5 }], "crew": [{}, { "facing": 90 }, { "kind": "officer", "facing": 180 }] }],
"cameras": [{ "level": 0, "x": 25, "y": 12, "facing": 90, "sweep": 100 }],
"drones": [{ "patrol": [{ "level": 0, "x": 12, "y": 6 }, { "level": 0, "x": 36, "y": 14, "wait": 3 }] }]
```

- A vehicle drives straight from stop to stop: give one stop to each corner, on a road at least as wide as it, with half its length free around each stop. Its stops do not move by themselves, and the scenery keeps off its way. The first of the crew drives. `facing` is where each looks from the front of the vehicle: 90 to its right, -90 to its left, 180 behind. Models, eras and seats are in [vehicles.ts](../../src/shared/mission/vehicles.ts).
- A camera drawn on a wall hangs from the side it looks at. `sweep` is how many degrees it turns in all, 0 for a fixed one. None in 1943.
- A drone flies straight over walls and fences, and sees nothing under a roof. Only in the 2020s.
- `stun`, `knife`, `uniform`, `hide`, `snipe` and `drown` count the guards first, then the crews, the cameras and the drones. The simulated player avoids machines, and shoots one only for a `snipe`.

### Marksman, technician and diver

```json
{ "who": "marksman", "snipe": 0 }
{ "who": "technician", "disable": { "alarm": 0 } }
{ "who": "diver", "drown": 0 }
```

- `snipe` waits for a place that sees the guard, with no other guard within 11 cells to hear the shot.
- `disable` also takes `{ "lock": 0 }`, counted among the doors with `"locked": true`, level after level, and `{ "camera": 0 }`. Aim a fixed camera away from the side the technician comes from.
- `drown` needs a guard who stops within a cell of the water, 7 s or more on a patrol. The simulated player swims at the surface and never dives.
