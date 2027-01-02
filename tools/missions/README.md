# Mission tools

They write missions from definitions, play them with the simulated player of [ADR 0010](../../docs/adr/0010-missions-are-proved-by-a-simulated-player.md) and rank them. Games are played two at a time, at a low priority; `WORKERS=4` plays more at once.

| Command                                | Does                                                                                                                                                                                                        |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run missions:make -- bank`        | All of the below but the ranking: builds, plays twice, tunes when lost, plays in full and reviews. `--aim=40` tells when it ranks far from the 40th, `--no-tune` leaves the definition alone                |
| `npm run missions:check -- bank`       | In seconds, without playing nor writing: what `missions:build` refuses, and the steps calm patrols alone rule out                                                                                           |
| `npm run missions:make -- --fast bank` | While writing: checks, builds and plays one game with 60 s of computing, or `SECONDS`. No tuning, no stats, no solution                                                                                     |
| `npm run missions:build -- bank`       | Turns `definitions/bank.json` into the mission and its walkthrough. Refuses a mission with a problem, or won by rushing                                                                                     |
| `npm run playtest -- bank`             | Plays 4 steady and 6 sloppy games, keeps a won one in `src/playtest/solutions` and the results in `stats.json`. `--quick` plays 2 steady games only, and keeps the score of an earlier full measure         |
| `npm run missions:tune -- bank`        | When the player cannot win: moves, turns or delays the guards, cameras, drones and vehicles in the way or adds cover, then leaves some out or tries other ways out, and writes what works in the definition |
| `npm run missions:review -- bank`      | Without playing: guards, vehicles, cameras and drones that watch nothing of use, objectives nobody watches, closed rooms, and what looks like other missions                                                |
| `npm run missions:rank`                | Writes `ranking.json` and fast times from `stats.json`, and the table of `docs/playtest.md`                                                                                                                 |

`missions:make` works on the missions it is given at once, on the same workers. When a quick game is lost, the other is stopped and the mission is tuned, unless `--no-tune`. While tuning, a change that `missions:check` rules out is only played when none of the others wins.

Without a name, `missions:build`, `playtest` and `missions:review` take every mission: hours for `playtest`. The long missions take minutes a game.

For a new mission: write its definition, `make --fast` until it wins, make, rank, then `npm test`. While writing, `npx vitest run src/playtest/proof -t bank` proves one mission alone. The skill `new-mission` does it from an idea. Building again refuses a mission changed by hand, in the editor or not, since its last build ([built.json](built.json) keeps its fingerprint): put the changes in the definition, or overwrite them with `npm run missions:build -- --force bank`. The first twenty missions and the training yard have no definition: they are only edited by hand, or in the editor.

A training ground, such as `practice-quarry`, has `"order": 0` in [stats.json](stats.json): `missions:rank` lists it apart from the ranked ones and keeps its `par`. Set both by hand before the first ranking. Its demonstration is written by hand in [src/game/lessons](../../src/game/lessons), with each order at the step of the world it is given, and listed in [lesson.ts](../../src/game/lesson.ts).

## On GitHub

The [Missions workflow](../../.github/workflows/missions.yml) runs `make`, `playtest` or `tune` on GitHub, one job a mission, all at once. It reads what is pushed on the branch, and commits nothing. GitHub only starts it once the workflow file is on `main`.

```sh
gh workflow run missions.yml --ref my-branch -f command=make -f missions="bank museum"
gh workflow run missions.yml --ref my-branch -f command=playtest -f missions=all
gh run list --workflow=missions.yml
gh run watch <run-id>
```

Each job leaves an artifact, even when the mission is lost: a patch of the files it changed, and `.playtest`. A job stops after 5 h 30. Download them out of the repository, then apply the patches one after the other, from its root, with nothing uncommitted in the files they change:

```sh
gh run download <run-id> --dir /tmp/missions-run
for patch in $(find /tmp/missions-run -name '*.patch' | sort); do git apply --3way --allow-empty "$patch" || break; done
mkdir -p .playtest && find /tmp/missions-run -path '*/.playtest/*.json' -exec cp {} .playtest/ \;
```

`--3way` stages what it applies, and merges the changes that the missions make to [stats.json](stats.json). It leaves a conflict there for two missions that had no stats yet, as both are added at its end: keep both entries, then `git add` the file and apply the patches that are left. Two runs of the same mission can conflict too: apply only one of them. Then `npm run missions:rank` and `npm test`.

A game gives up after a time of computing: on a runner slower than your computer, one that wins here may be lost there.

## When a mission is lost

`playtest` and `missions:make` tell why, and write the details of each game in `.playtest/bank.json`, which is not committed. The [diagnosis](../../src/playtest/diagnosis.ts) is worked out from the calm patrols and the most direct way to the step that failed: which parts of it are watched, by which guards and how much of the time, and the longest time nobody looks. Guards, vehicles, cameras and drones are numbered from 0, each in their own list, as in the definition: `camera 1`. The player may have tried other ways, which it does not tell. A game lost for air says so, with the air that was left and how far the nearest was.

## Definitions

A definition is plain JSON, checked by [definition.ts](definition.ts). It has the fields of a mission, as in [schema.ts](../../src/shared/mission/schema.ts), without `format` and `par`, which the tools set, and with these differences:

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
- A drone flies straight over walls and fences, and sees nothing under a roof. Only in the 2020s and 2350.
- A vehicle with `"convoy": true` is absent until a `convoy` event brings it in. It needs no `crew`, drives to its last stop and stays there. Give a `destroy` objective `"detonator": true` for a charge which waits for the order: fired by `{ "who": "sapper", "detonate": 1 }` once a convoy is within 3 cells of a charge, or the mission is lost. A variant sets both with `detonators`, the objectives of the original, and `vehicles`.
- A `destroy` objective with `"opens": { "from": [16, 9], "to": [16, 12] }` takes that stretch of wall with its target, which stands on it, such as a `cracked-wall`. Both people and sight go through it afterwards.
- `stun`, `knife`, `uniform`, `hide`, `snipe`, `railgun` and `drown` count the guards first, then the crews, the cameras and the drones. The simulated player avoids machines, and shoots one only for a `snipe`.

### Marksman, technician and diver

```json
{ "who": "marksman", "snipe": 0 }
{ "who": "technician", "disable": { "alarm": 0 } }
{ "who": "diver", "drown": 0 }
```

- `snipe` waits for a place that sees the guard, with no other guard within 11 cells to hear the shot.
- `disable` also takes `{ "lock": 0 }`, counted among the doors with `"locked": true`, level after level, and `{ "camera": 0 }`. Aim a fixed camera away from the side the technician comes from.
- `drown` needs a guard who stops within a cell of the water, 7 s or more on a patrol. The simulated player swims at the surface and never dives.

In 2350, `snipe` and `disable` are refused. `drown` drags a guard out from open space, through the airlock that leads to it.

### 2350

A definition also takes the fields of a mission of that era: `faction`, `airless`, `air`, `airStations`, `panels`, links of kind `airlock` and surfaces of kind `space`. These steps exist in this era only:

```json
{ "who": "marksman", "railgun": 0 }
{ "who": "technician", "hack": { "airlock": 0 } }
{ "who": "spy", "refill": 0 }
{ "who": "sapper", "breach": 0 }
```

- `railgun` shoots through inner walls a guard whom someone sees at that moment: a teammate can be sent to watch first, with a `go`.
- `hack` also takes `{ "camera": 0 }`, `{ "alarm": 0 }` and `{ "lock": 0 }`. On an airlock it locks it, or unlocks it when it is locked.
- `refill` and `breach` count the air stations and the panels from 0. After a breach, the simulated player waits in a room that kept its air.
- It plays neither the pulse nor the hologram.

In an airless mission, the player plans to keep 35 % of the supply at all times, waits inside, goes back inside after each order unless it was a `go`, and fills up on its own when it finds no way with the air left. A game is won only if nobody ever had less than 25 %. An extraction out in the vacuum does not work well: whoever waits there goes back inside, and `missions:tune` proposes none.

What the first missions of the era taught:

- A `go` ends where nobody looks for 45 s: send a witness to a corner no patrol ever sweeps, or the step finds no way.
- Refills written in the walkthrough, one before each long trip out, say more clearly than the player's own what the mission intends.
- A way that needs a hologram or a pulse is shown by a test of `src/playtest`, as [greenhouse.test.ts](../../src/playtest/greenhouse.test.ts) does.
- A game has 300 s of computing, 200 when tuning, and is then lost as `out of time`: large maps take longer to search.

## Dogs and the dog handler

The rules are in [docs/dogs.md](../../docs/dogs.md).

```json
"team": [{ "specialist": "handler", "start": { "level": 0, "x": 4, "y": 26 }, "supplies": { "steaks": 5 } }, { "specialist": "infiltrator", "start": { "level": 0, "x": 6, "y": 27 } }],
"guards": [{ "kind": "patroller", "patrol": [{ "level": 0, "x": 12, "y": 14, "wait": 4 }, { "level": 0, "x": 26, "y": 14, "wait": 4 }] }],
"dogs": [{ "master": 0 }],
"objectives": [{ "kind": "take", "name": { "fr": "Prendre les steaks de la cuisine", "en": "Take the steaks of the kitchen" }, "optional": true, "item": "steaks", "at": { "level": 0, "x": 4, "y": 4 } }]
```

- `master` is the number of a guard in the game, followers counted, as for `stun`; a vehicle crew cannot have a dog. The dog starts where its master does.
- The `handler` is refused in a mission without dogs, and in 2350. Without `supplies`, 3 steaks.
- Taking the `steaks` item gives 2 more.
- 8 dogs at most. They do not count among the 25 guards, nor in the rank of the mission.
- `missions:tune` moves a handler, and so their dog, but never leaves them out. A dog in the way is blamed on the handlers.
- Walkthrough step `{ "who": "handler", "steak": 0 }`: throws a steak where the dog, by its place in `dogs` (not a guard number), eats it and falls asleep unseen. A sleeping dog is carried with `hide`, by its number in the game, which comes after all guards, crews, cameras and drones.

## Timed charges and awaited guards

```json
"events": [{
  "trigger": { "kind": "guard", "guard": 3, "level": 0, "shape": { "x": 30, "y": 10, "width": 8, "height": 6 } },
  "warning": 20,
  "message": { "fr": "Les officiers entrent", "en": "The officers are in" },
  "effects": [{ "kind": "fuse", "objective": 2 }]
}]
```

- A `guard` trigger fires when that guard, by their number in the game, walks into the zone on their own feet. Their patrol brings them there, or a `relief` effect of an earlier event.
- A `fuse` effect names a `destroy` objective without `detonator`. The charge laid on it waits; the event arms it as the radio speaks, and it blows after `warning`. The mission is lost if no charge is laid by then.
- With a `fuse` effect, the mission is also lost if the awaited guard is down (stunned, tied or dead) before reaching the zone: the meeting is cancelled.
- The walkthrough only needs the `charge` step: the simulated player stands clear and does not wait for the blast.

## Passers-by

```json
"crowds": [{ "route": [{ "level": 0, "x": 12, "y": 8, "wait": 4 }, { "level": 0, "x": 30, "y": 8 }], "members": 8, "gap": 1.2 }]
```

- A crowd walks its closed route straight from stop to stop, so give a stop to each corner. All stop when the first one does, the others lined up behind.
- A route stays on one level and out of restricted zones, and is longer than `members × gap`. 30 passers-by at most in a mission.
- Three of them within 3 cells hide someone: crowds less than about 5 cells apart let the team change from one to the other. Fewer than 8 members with a gap of 1.2 rarely make a cover that holds.
- What a crowd does not cover (taking, a takedown, a shot) waits for nobody to look. A `go` step only asks its goal to stay safe for a moment, so end the steps of a specialist whom another follows out of sight.

## Wards

```json
"wards": [{ "name": { "fr": "Ambassadeur", "en": "Ambassador" }, "look": "ambassador", "voice": "man", "tied": true, "members": [{ "level": 0, "x": 20, "y": 6 }] }],
"objectives": [{ "kind": "escort", "name": { "fr": "Escorter l'ambassadeur", "en": "Escort the ambassador" }, "group": 0, "level": 0, "shape": { "x": 2, "y": 14, "width": 6, "height": 6 } }]
```

- `look` is `ambassador`, `banker`, `captive`, `resistant`, `deportee`, `prisoner-of-war`, `airman` or `mourner`. `minimum` on the objective lets some of a group be lost.
- Passers-by hide wards as they hide specialists, except from an officer nearby: a crowd can cover a way out.
- `"scatter": true` on an escort objective: once safe, the wards run off the nearest edge of the map and are seen no more.
- `"passing": true` on an escort objective: a stop on the way. It is done once the group stands in the zone, and they can be led on. Their last escort objective only keeps them safe once every required stop is done.
- In a walkthrough, `{ "who": "spy", "escort": 0 }` takes in charge the group of objective 0, and `{ "who": "spy", "wait": true }` leaves whoever follows where they are. A `go` step ends once the wards have caught up.
- The simulated player asks every spot to stay safe for as long as the file takes to pass: keep cover long enough for the whole group, and groups small.

## Drafts

A mission of [drafts](../../src/shared/mission/drafts) is hidden from the players. Its walkthrough is in `src/playtest/drafts/walkthroughs`. `npm run playtest -- deimos-yard` and `npm run missions:review -- deimos-yard` take it by its name: the won game goes to `src/playtest/drafts/solutions`, and it has no stats nor rank.
