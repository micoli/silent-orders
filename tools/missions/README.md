# Mission tools

They write missions from a shorthand, play them with the simulated player of [ADR 0010](../../docs/adr/0010-missions-are-proved-by-a-simulated-player.md) and rank them. Games are played two at a time, at a low priority; `WORKERS=4` plays more at once.

| Command                          | Does                                                                                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run missions:build -- bank` | Turns `definitions/bank.json` into the mission and its walkthrough. Refuses a mission with a problem, or won by rushing                             |
| `npm run playtest -- bank`       | Plays 4 steady and 6 sloppy games, keeps a won one in `src/playtest/solutions` and the results in `stats.json`. `--quick` plays 2 steady games only |
| `npm run missions:tune -- bank`  | When the player cannot win: tries fewer guards and other ways out, and writes what works in the definition                                          |
| `npm run missions:rank`          | Sets ranks and fast times from `stats.json`, and writes the table of `docs/playtest.md`                                                             |

Without a name, `missions:build` and `playtest` take every mission: hours for `playtest`. The long missions take minutes a game.

For a new mission: write its definition, build, play (tune, build and play again if it is lost), rank, then `npm test`. Building again overwrites what the editor changed in a mission. The first twenty missions and the training yard have no definition: they are only edited by hand, or in the editor.

## Shorthand

Lists are separated by `;`, coordinates are in cells, and `@1` puts a place on the level above.

| Key                              | Holds                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `id`, `fr`, `en`, `brief`        | Names, and the briefing in French then English                                                               |
| `era`, `g`, `l`, `w`, `h`        | Era, ground, light, width, height                                                                            |
| `surf`                           | `road x y width height`. What is laid over water after it opens a way through                                |
| `rooms`                          | `office name \| x y width height > floor`. The type furnishes the room: see `ROOMS` in `author.mjs`          |
| `walls`, `fences`                | `x1 y1 x2 y2`, or `ring x y width height`                                                                    |
| `doors`                          | `x1 y1 x2 y2`, on a wall or a fence                                                                          |
| `f`                              | Furniture put by hand: `truck x y turn/x y turn`                                                             |
| `wild`                           | Scattered around: `palm*14 rock*7`                                                                           |
| `up`                             | Levels above, with the same keys and `floors`                                                                |
| `links`                          | `stairs level x y x y`, also `ladder` and `climb`                                                            |
| `guards`                         | `p` patroller, `s` sentry, `o` officer, then stops as `x,y,seconds,facing`, and `+2` for followers           |
| `alarms`, `reinf`, `restr`, `ex` | Alarm boxes, `x y x3` reinforcements, restricted zones, extraction                                           |
| `team`                           | `inf x y; spy x y; sap x y`                                                                                  |
| `obj`                            | `take item x y \| fr \| en`, `destroy model x y turn`, `reach x y width height`; `?` first makes it optional |
| `walk`                           | The idea of the simulated player: `sap cut x,y; inf take 0; sap charge 1; inf go x,y`                        |
| `salt`                           | Another number, another scattering                                                                           |
