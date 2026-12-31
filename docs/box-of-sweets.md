# The box of sweets: scenario

Status: built (`box-of-sweets`) and won by the simulated player, not yet played by a person. It needs crowds: see [crowds.md](crowds.md). The positions are in `tools/missions/definitions/box-of-sweets.json`; times are still guesses.

| | |
|---|---|
| Era | Cold War |
| Place and time | Moscow, a market square off a boulevard, an October afternoon in 1962 |
| Team | Spy, infiltrator |
| Map | 80 × 60 cells, and a storeroom upstairs |
| Light and ground | Day; road and concrete |
| Aimed time | 15 minutes |

## Briefing

**fr** : Notre contact se sait suivi. Sa boîte de bonbons est dans la réserve du marchand de miel, au-dessus de la halle : on n’y monte que par le mur. Une marque à la craie la confirme, au kiosque du boulevard, où la milice tient un poste. Rentrez par le métro. La milice regarde tout le monde, mais pas une foule.

**en**: Our contact knows they are followed. Their box of sweets is in the honey seller’s storeroom above the covered hall: the only way up is the wall. A chalk mark confirms it, at the kiosk on the boulevard, where the militia holds a post. Leave by the metro. The militia watches everyone, but not a crowd.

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
  | [metro] |                                  +---------+  y 34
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
| Low walls | Around the square | Openings on the boulevard, the lane and the west street, where the crowds pass |
| South lane | y 46 to 60 | The shop and its queue, parked cars |
| West street | x 0 to 12 | The metro entrance at 6, 30: extraction |
| Market square | x 12 to 62, y 10 to 46 | Four rows of stalls, a fountain at the centre |
| Boulevard | y 0 to 10 | Trees, benches |
| Kiosk post | x 44 to 52, y 0 to 8 | Walled, one gate to the south, a sentry facing it: the mark |
| Honey stall | 52, 31.5 | Where the market crowd stops |
| Storeroom | Above the covered hall, x 70 to 79 | The box. Only up the wall at 70, 40 |
| Militia yard | x 62 to 80, y 10 to 34 | Restricted zone |
| Covered hall | x 62 to 80, y 34 to 46 | A door on the square and one on the lane, a way round to the honey stall |

## Passers-by

30 in three crowds, plus 10 strolling couples and 5 families on the square, the west street, the boulevard and the south lane. The crowds are too far apart from one another to hand over except where their routes meet.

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
| Sentries of the square | 4 | Watching the alleys between stalls: one to the south-west, two to the north, one to the south-east |
| Patrols of two | 2 (4 men) | One along the boulevard, one along the south lane |
| Patrollers of the stalls | 3 | Alone, one to each half of the square and one in the hall |
| Militia yard | 3 | Two sentries at the gate, one at rest inside |
| Sentry of the kiosk | 1 | At the back of the post, facing the gate |
| Officer | 1 | A long round: yard, honey stall, fountain, kiosk, yard |

The alarm is at the gate of the yard. Reinforcements: 4, from the boulevard.

## Course of the mission

| Step | Who | What the player does | What makes it hard |
|---|---|---|---|
| 1. The hall | Infiltrator | Gets to the covered hall and stuns the patroller | The lane patrol, the sentry facing the hall |
| 2. The uniform | Spy | Joins the infiltrator and takes the militiaman's uniform | Changing gives away while it lasts |
| 3. The box | Infiltrator | Climbs to the storeroom and takes it | Nobody else can get up |
| 4. The mark | Spy | Walks in uniform into the kiosk post and reads the chalk | The officer sees through the uniform from close |
| 5. The metro | Both | Cross back to the west | The infiltrator has only the crowds |

## Ways and roles

- **Infiltrator**: alone able to climb to the box. There is no ladder nor stairs.
- **Spy**: in a militia uniform, alone able to walk past the sentry of the kiosk. The uniform does not work in a restricted zone, so the post is not one.
- **What is not enforced**: either specialist can still shoot the sentry of the kiosk, or run for the mark and set off the alarm. Only the climb is closed to the spy by the rules themselves.

## Objectives

1. Reach the kiosk and read the mark (`reach`).
2. Take the box of sweets (`take`, the item `sweets`).
3. Leave by the metro (extraction).
4. Secondary: no alarm (`quiet`).

The box is upstairs from the start: the mark is an objective, not a lock on it.

## What the proof found

The simulated player wins 4 games out of 4 played steadily and 6 out of 6 played sloppily, in 4 min 25 s with 12.5 orders a minute (two games with an alarm). The rank is left at 148, so that no other mission moves; `missions:rank` would put it at 135.

`src/playtest/box-of-sweets.test.ts` holds what the mission asks for:

- the spy alone cannot get the box, nor with the infiltrator only walking to the metro;
- the infiltrator alone, taking the box, finds no unseen way to the mark;
- without the crowds the walkthrough is not won, even with the couples. Only the infiltrator's way back then fails: the spy does without them, in uniform.

The militia yard and two patrollers (guards 11 to 13 of the file) watch no direct way.

## To check

- **The time.** The simulated player knows the patrols and never hesitates. 15 minutes for a person is a guess, to be measured, and the mission may well be shorter.
- **Performance.** The map has the size of the target, with 18 guards and 30 passers-by: to measure on a phone.
- **Waiting.** A crowd that takes long to come back turns patience into boredom. No handover should ask for more than 40 s of waiting: not measured.

## Historical reference

[Oleg Penkovsky](https://en.wikipedia.org/wiki/Oleg_Penkovsky), a colonel of the GRU who handed documents to the British and the Americans in 1961 and 1962, among other ways in a box of sweets given to the children of Janet Chisholm, the wife of an MI6 officer, on Tsvetnoy Boulevard. He was arrested in 1962 and executed in 1963. The mission is fiction and names none of them. The linked article does not tell of the sweets: that detail still needs a source.
