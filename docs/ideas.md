# Ideas

What has been proposed to make the game grow, when, and what became of it. Nothing here is decided: a retained idea gets its own specification. Terms are in [GLOSSARY.md](../GLOSSARY.md).

Status: **built**, **partly**, **open** (proposed, not built), **excluded** (out of scope of [spec.md](spec.md)).

## Timeline

| Date | Proposed | Since then |
|---|---|---|
| 2026-12-25 | First version: what is left out | Marksman, technician, diver, wards and sharing saves by file built; the rest open or excluded |
| 2026-12-26 | Three missing specialists; historical sources and a 1914–1918 era | Specialists built; sources and era open |
| 2026-12-28 | Mid-mission events, optional objectives; conflicts of the 20th and 21st centuries; the era of 2350 | Events and 2350 built; the rest open |
| 2026-12-29 | Cross-dependencies between specialists, proof by removal | Built for evolved missions; 119 of them only have the quick proof |
| 2026-12-30 | New mechanics; crowds; nine hostage rescues | Crowds built (first version), two rescues built |
| 2027-01-01 | Tension and longer missions | Open |

## Open ideas from earlier work

### Mechanics

| Idea | Since | Status |
|---|---|---|
| Doors left open, noticed by the next guard | 12-30 | open |
| Traces noticed on the next round: cut fence, disabled alarm, missing object | 12-30 | open |
| Light and shadow at night, lamps that can be shot | 12-30 | open |
| Cover noise at regular intervals: train, bell, generator | 12-30 | open |
| Cutting the power at a fuse box ([specialists.md](specialists.md)) | 12-26 | open |
| Holding a surprised guard at gunpoint, false orders from the spy, bait | 12-30 | open |
| Questioning an officer to reveal patrols or a hidden objective | 12-30 | open |
| Crates or crane loads dropped as an accident | 12-30 | open |
| Parked vehicles used as a diversion | 12-30 | open |
| Passers-by who flee, witness or get killed ([crowds.md](crowds.md)) | 12-30 | open |
| Photograph instead of take; sabotage which goes off after the extraction | 12-30 | open |
| Equipment chosen before the mission | 12-30 | open |
| Optional objectives: nobody killed, never seen, under a time | 12-28 | partly: only `quiet` |
| Dogs, sweeping searchlights, microphones | 12-25 | excluded |
| Boats, driving by the team ([specialists.md](specialists.md)) | 12-26 | excluded |
| A rover driven by guards, the sound of ventilation in 2350 ([era-2350.md](era-2350.md)) | 12-28 | open |

### Content and structure

| Idea | Since | Status |
|---|---|---|
| Hostage rescues ([hostage-missions.md](hostage-missions.md)) | 12-30 | partly: 2 of 9 |
| Operation Bruneval, then a 1914–1918 era | 12-26 | open |
| Missions from the resistance and operations of China, Algeria, Iraq, Spain, Afghanistan, Ukraine, Venezuela, Greece, Chile, Poland, Tibet | 12-28 | open |
| A campaign whose missions follow each other with consequences | 12-28 | excluded |
| Sharing missions between players | 12-25 | excluded |

### Interface (`TODO.md`)

| Idea | Status |
|---|---|
| Simpler use of plans | open |
| Better faces | open |

## Tension (2027-01-01)

Events already have triggers on a zone and on the time elapsed ([events.ts](../src/shared/mission/events.ts)), but the 127 evolved missions only use the objective trigger, and one base mission out of 206 has events. Whether the simulated player copes with zone and time triggers in a long mission has not been tried.

| Idea | In play | Engine work |
|---|---|---|
| Final hunt: waves come after the last objective | The way out becomes a flight | none |
| Three acts on one map, the plan changing twice | 20 minutes without repetition | none |
| Deadline: the train leaves, the execution is at dawn | Speed against stealth, with a real failure | medium |
| Lasting alert: each alarm or body found hardens the garrison | Mistakes cost without ending the game | medium |
| Enemy marksman to locate before crossing | Deadly areas to go round | medium |
| Rising dawn: vision cones grow with time | Pressure without a clock | small to medium |
| Capture instead of death: a fallen specialist is taken and must be fetched | A failure becomes a story | large |
| Hunter: a named officer who follows the team's traces | An opponent to dread | large |

Limit: reinforcements search and then leave the map, so a hunt has to come in waves.

## Long scenarios (2027-01-01)

| Name | Era | Story | Needs |
|---|---|---|---|
| The burnt man | Cold War | Bring an agent out, learn on the way that they are watched, change the way out twice | none |
| The pianist | 1943 | Escort a radio operator who transmits from three places while a direction-finding truck closes in | partly possible with `relief` and `reinforcements` |
| Before dawn | 1943 | Get into a prison, find the right cell, leave before the relief | deadline |
| The midnight bridge | 1943 | Mine a bridge, stay hidden until the convoy is on it, then blow it | deadline, vehicle on cue |
| Decompression | 2350 | A station empties one compartment after another | breach effect |

## Suggested order

1. The burnt man as a pilot, in three acts with a final hunt: it tests zone and time triggers without engine work.
2. If it is tense when played by hand: the deadline, then the lasting alert.

The simulated player proves that a mission can be won, not that it is fun.
