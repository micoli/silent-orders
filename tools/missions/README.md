# Mission tools

They write missions from definitions, play them with the simulated player of [ADR 0010](../../docs/adr/0010-missions-are-proved-by-a-simulated-player.md) and rank them. Games are played two at a time, at a low priority; `WORKERS=4` plays more at once.

| Command                          | Does                                                                                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run missions:build -- bank` | Turns `definitions/bank.json` into the mission and its walkthrough. Refuses a mission with a problem, or won by rushing                             |
| `npm run playtest -- bank`       | Plays 4 steady and 6 sloppy games, keeps a won one in `src/playtest/solutions` and the results in `stats.json`. `--quick` plays 2 steady games only |
| `npm run missions:tune -- bank`  | When the player cannot win: tries fewer guards and other ways out, and writes what works in the definition                                          |
| `npm run missions:rank`          | Sets ranks and fast times from `stats.json`, and writes the table of `docs/playtest.md`                                                             |

Without a name, `missions:build` and `playtest` take every mission: hours for `playtest`. The long missions take minutes a game.

For a new mission: write its definition, build, play (tune, build and play again if it is lost), rank, then `npm test`. Building again overwrites what the editor changed in a mission. The first twenty missions and the training yard have no definition: they are only edited by hand, or in the editor.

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
| `salt`                     | Another number, another scattering                                                                                              |

Starts, stops, alarm boxes and ends of links move to the closest free place when something is in the way.
