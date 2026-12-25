# Playtest report

What the simulated player of [ADR 0010](adr/0010-missions-are-proved-by-a-simulated-player.md) made of each mission, alone, giving one order at a time, without pausing or loading a save. Produced by `npm run playtest` on 2026-12-25.

- **Steady**: games won out of 4 by a hand that reacts within 0.3 to 0.6 s and clicks within 0.15 cell of its target.
- **Sloppy**: games won out of 6 by a hand that reacts within 0.4 to 1.3 s and clicks within 0.35 cell.
- **Time** and **orders a minute**: the steady game that is committed and replayed by the tests. The fast medal asks for about 1.6 times that time.

| Rank | Mission | Era | Guards | Objectives | Steady | Sloppy | Time | Orders a minute |
|---|---|---|---|---|---|---|---|---|
| – | Training yard | cold-war | 4 | 3 | 4/4 | 6/6 | 1:38 | 19.6 |
| 1 | The orchard | 1943 | 3 | 2 | 4/4 | 5/6 | 0:42 | 21.4 |
| 2 | The mill | 1943 | 4 | 2 | 4/4 | 6/6 | 1:09 | 18.2 |
| 3 | The embassy | cold-war | 6 | 3 | 4/4 | 6/6 | 1:25 | 7.8 |
| 4 | The listening post | cold-war | 7 | 3 | 4/4 | 6/6 | 2:23 | 15.5 |
| 5 | The rail yard | 1943 | 8 | 3 | 3/4 | 6/6 | 2:40 | 26.3 |
| 6 | The checkpoint | cold-war | 6 | 2 | 3/4 | 5/6 | 1:36 | 23.2 |
| 7 | The desert depot | 1943 | 7 | 4 | 4/4 | 6/6 | 2:53 | 18.4 |
| 8 | The arctic station | cold-war | 8 | 3 | 4/4 | 6/6 | 2:45 | 16.4 |
| 9 | The solar farm | 2020s | 6 | 3 | 4/4 | 6/6 | 3:25 | 14.6 |
| 10 | The helicopter base | cold-war | 12 | 5 | 4/4 | 6/6 | 3:34 | 14.9 |
| 11 | The missile wood | cold-war | 10 | 4 | 4/4 | 6/6 | 4:34 | 19.9 |
| 12 | The coastal battery | 1943 | 9 | 4 | 4/4 | 4/6 | 4:29 | 16.5 |
| 13 | The container port | 2020s | 10 | 3 | 4/4 | 4/6 | 3:39 | 21.4 |
| 14 | The collector’s villa | 2020s | 6 | 3 | 4/4 | 2/6 | 1:40 | 21.6 |
| 15 | The laboratory | 2020s | 11 | 4 | 4/4 | 2/6 | 4:45 | 14.1 |
| 16 | The castle | 1943 | 11 | 3 | 4/4 | 2/6 | 3:35 | 17.5 |
| 17 | The reactor | cold-war | 14 | 4 | 3/4 | 3/6 | 5:25 | 17.5 |
| 18 | The dam | 1943 | 12 | 4 | 3/4 | 2/6 | 5:57 | 16.5 |
| 19 | The headquarters | cold-war | 18 | 5 | 4/4 | 2/6 | 5:41 | 17.6 |
| 20 | The drone base | 2020s | 14 | 5 | 4/4 | 1/6 | 9:53 | 18.1 |

Ranks follow these results together with the size of the mission and its number of guards; ten games are too few to separate neighbours. The simulated player foresees the patrols without having to watch them first, so a person takes longer, and a mission it loses often is not proved hard for a person, nor the other way round. It mostly sneaks: stealing uniforms, talking, traps and grenades are left for people to find.
