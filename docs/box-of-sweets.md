# The box of sweets: scenario

Status: draft. It needs crowds, which are not built: see [crowds.md](crowds.md). Positions, counts and times are starting points, to be tuned by playing.

| | |
|---|---|
| Era | Cold War |
| Place and time | Moscow, a market square off a boulevard, an October afternoon in 1962 |
| Team | Spy, infiltrator |
| Map | 80 × 60 cells, one level |
| Light and ground | Day; road and concrete |
| Aimed time | 15 minutes |

## Briefing

**fr** : Notre contact se sait suivi. Il a laissé une boîte de bonbons sous l'étal du marchand de miel, de l'autre côté de la place. Une marque à la craie, près du kiosque du boulevard, dira si elle y est. Prenez-la et repartez par le métro. La milice regarde tout le monde, mais pas une foule.

**en**: Our contact knows they are followed. They left a box of sweets under the honey seller's stall, across the square. A chalk mark by the kiosk on the boulevard will tell whether it is there. Take it and leave by the metro. The militia watches everyone, but not a crowd.

## Context

A note from the team that tails the contact.

**fr** :

> Objet sorti à 8 h 40. Métro, deux changements, puis le marché. Il a acheté du miel, ce qu'il n'avait jamais fait.
>
> Il est reparti les mains vides. Il n'avait pas les mains vides en arrivant, le camarade Orlov en est presque sûr.
>
> Nous demandons deux hommes de plus sur la place. On nous répond qu'il y a déjà la milice, et que les jours de queue on n'y voit rien.

**en**:

> Subject left at 8.40. Metro, two changes, then the market. He bought honey, which he had never done.
>
> He left with empty hands. They were not empty when he came, Comrade Orlov is nearly sure.
>
> We ask for two more men on the square. We are told the militia is there already, and that on queue days nobody can see a thing.

## Map

North is at the top, x grows to the east and y to the south.

```
x 0        12                                 62        80
  +---------+----------------------------------+---------+  y 0
  |              BOULEVARD          [kiosk]              |
  +---------+----------------------------------+---------+  y 10
  |         |                                  |         |
  |  WEST   |          MARKET SQUARE           | MILITIA |
  |  STREET |   stalls      (centre)   stalls  |  YARD   |
  | [metro] |                     [honey]      +---------+  y 34
  |         |                                  | COVERED |
  |         |                                  |  HALL   |
  +---------+----------------------------------+---------+  y 46
  |                SOUTH LANE   [shop]                   |
  | [courtyard]                                          |
  +------------------------------------------------------+  y 60
```

| Place | Where | What is there |
|---|---|---|
| Courtyard | 4, 55 | Start. Walled, out of sight |
| South lane | y 46 to 60 | The shop and its queue, parked cars, two backyards |
| West street | x 0 to 12 | The metro entrance at 6, 30: extraction |
| Market square | x 12 to 62, y 10 to 46 | Four rows of stalls, a fountain at the centre |
| Boulevard | y 0 to 10 | Trees, benches, the kiosk at 48, 5 |
| Honey stall | 52, 30 | The box |
| Militia yard | x 62 to 80, y 10 to 34 | Restricted zone |
| Covered hall | x 62 to 80, y 34 to 46 | Two doors, a way round to the honey stall |

## Passers-by

30 in three crowds, too far apart from one another to hand over except where their routes meet.

| Crowd | Members | Route | Stops |
|---|---|---|---|
| The queue | 10 | South lane to the south of the square and back | Long, at the shop |
| The metro | 10 | West street to the fountain and back | Short, at the metro |
| The market | 10 | Round the stalls, from the fountain to the honey stall, out to the boulevard | At each row |

The queue meets the metro flow south-west of the fountain, and the metro flow meets the market round at the fountain.

## Guards

17 and an officer.

| Who | Count | Where |
|---|---|---|
| Sentries of the metro | 2 | Either side of the entrance, facing the square |
| Sentries of the square | 4 | At its corners, watching the alleys between stalls |
| Patrols of two | 2 (4 men) | One along the boulevard, one along the south lane |
| Patrollers of the stalls | 3 | Alone, one to each half of the square and one in the hall |
| Militia yard | 4 | Two sentries at the gate, two at rest inside |
| Officer | 1 | A long round: yard, honey stall, fountain, kiosk, yard |

The alarm is at the gate of the yard. Reinforcements: 4, from the boulevard.

## Course of the mission

| Step | What the player does | What makes it hard | Time |
|---|---|---|---|
| 1. The courtyard | Watches the lane, then slips into the queue | The patrol of two; the queue only moves now and then | 2 min |
| 2. The square | Passes from the queue to the metro flow, then to the fountain | The first handover, under two sentries | 3 min |
| 3. The mark | Joins the market crowd up to the boulevard and reads the chalk at the kiosk | The crowd leaves the kiosk before the patrol does | 3 min |
| 4. The box | Comes back to the honey stall and takes it | Taking gives away: the officer and the stall patroller must look elsewhere | 4 min |
| 5. The metro | Crosses the whole square to the west | The officer now starts from the honey stall, and the flow has to be waited for | 3 min |

## Ways and roles

- **Spy**: alone able to distract the officer or a patroller while the box is taken. A militia uniform, taken in the hall, opens the yard, a short way between the kiosk and the honey stall.
- **Infiltrator**: clears a blind corner, hides the body, and climbs the wall of the backyards to reach the hall without the crowd.
- **The bold way**: through the hall, with two guards to put out of the way and their bodies to hide, and no crowd needed for the box.

## Objectives

1. Reach the kiosk and read the mark (`reach`).
2. Take the box of sweets (`take`, a new item to draw; `film` until then).
3. Leave by the metro (extraction).
4. Secondary: no alarm (`quiet`).

The box is on the stall from the start: the mark is an objective, not a lock on it.

## To check

- **The time.** The simulated player wins the missions in 1 to 10 minutes, knowing the patrols and never hesitating. 15 minutes for a person is a guess, to be measured.
- **Performance.** The map has the size of the target, with 18 guards and 30 passers-by: to measure on a phone.
- **Waiting.** A crowd that takes long to come back turns patience into boredom. No handover should ask for more than 40 s of waiting.
- **The proof.** The prototype crossed a square of 24 × 16 only.

## Historical reference

[Oleg Penkovsky](https://en.wikipedia.org/wiki/Oleg_Penkovsky), a colonel of the GRU who handed documents to the British and the Americans in 1961 and 1962, among other ways in a box of sweets given to the children of Janet Chisholm, the wife of an MI6 officer, on Tsvetnoy Boulevard. He was arrested in 1962 and executed in 1963. The mission is fiction and names none of them.
