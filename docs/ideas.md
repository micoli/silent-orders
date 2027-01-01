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

Each one is an original and its [evolved version](evolved-missions.md). Every number is a starting point, to be tuned with the simulated player; a long mission has 6 to 9 objectives. Maps stay within 80 × 60 cells and 25 guards. The people led to safety are wards. Invented missions: no real person is a ward, a guard or a specialist.

| Name (fr / en) | Era | Team | Map | Guards, original + evolved | Engine work |
|---|---|---|---|---|---|
| L'homme brûlé / The burnt man | Cold War | 4 | 80 × 56 | 18 + 4 | none expected |
| Le pianiste / The pianist | 1943 | 4 | 72 × 60 | 17 + 4 | transmission objective (optional) |
| Avant l'aube / Before dawn | 1943 | 4 | 64 × 56 | 20 + 3 | deadline |
| Le pont de minuit / The midnight bridge | 1943 | 4 | 80 × 48 | 19 + 4 | convoy on cue, detonator |
| Décompression / Decompression | 2350 | 4 | 64 × 48 | 16 + 3 | breach effect |

The evolved guards are those of the variant; reinforcements come on top. Events allow one to six reinforcements each, who search and then leave. [Evolved missions](evolved-missions.md) asks for two events a variant; these long ones use four or five, which the format accepts.

### 1. The burnt man

**Story.** Warsaw, a winter night. A staff officer who has copied the plans of his own army for years is about to be arrested. Fetch him, and the film he hid, and get him out before the city closes. His flat is already watched, which nobody told the team.

**History.** *Ryszard Kukliński* (fr, en): a Polish colonel who passed Warsaw Pact plans to the CIA and was taken out of Poland in 1981, shortly before martial law. Nod: *L'Espion qui venait du froid* / *The Spy Who Came in from the Cold*. The mission borrows the situation, not the course of events. Oleg Gordievsky is already referenced by `helsinki-train`.

**Map**, night, snow. Apartment blocks and a courtyard to the west (his flat on level 1), a tram depot in the middle, the river and its quay to the south, a freight yard to the north-east. Three possible ways out: a car behind the church, the quay, the yard.

**Guards.** 18: 6 sentries, 9 patrollers, 2 officers, 1 car with its driver. One camera at the depot.

**Team.** Infiltrator, spy, technician, marksman. **Wards**: the officer.

**Original.** Reach the flat, take the film, escort him to the car, extract. Optional: nobody notices.

**Evolved**, three acts:

| Trigger | Warning, then effect |
|---|---|
| Zone: the stairs of the block | The flat is watched: two patrols change |
| Objective: film taken | The car is seized: the meeting moves to the quay (hidden escort objective, extraction moves) |
| Zone: the depot | Search of the quarter: 4 reinforcements |
| Objective: officer safe | Final hunt: 6 reinforcements, then the exit moves to the freight yard |

**Cooperation.** The technician opens the flat and blinds the depot camera for the spy; the spy in uniform holds the officer of the checkpoint while the infiltrator takes the ward across; the marksman shoots the guard on the depot roof, out of anyone's reach.

**Engine.** Nothing new is expected. To try first: zone triggers in a long mission, and an escort objective revealed by an event.

### 2. The pianist

**Story.** A small town in occupied France, spring 1943. London waits for three messages. The radio operator must send each from a different place, while the enemy takes bearings.

**History.** *Noor Inayat Khan* (fr, en): the first woman wireless operator sent by the SOE into occupied France, betrayed and executed at Dachau. *Radiogoniométrie* / *Direction finding* (fr, en): how transmitters were traced. The operator of the mission is invented and survives if the team does its work.

**Map**, dusk. A market square and its church, a mill on a stream, a farm on the edge of the fields, hedged lanes between them.

**Guards.** 17: 5 sentries, 9 patrollers, 1 officer, and a direction-finding truck with its driver and one passenger.

**Team.** Infiltrator, spy, sapper, marksman. **Wards**: the operator.

**Original.** Bring the operator to the attic, the mill, then the barn (three places), take the codes, extract.

**Evolved:**

| Trigger | Warning, then effect |
|---|---|
| Objective: first transmission | The truck drives to the north quarter |
| Objective: second transmission | 4 reinforcements at the mill, patrols close on the square |
| Time: 12 min | Curfew: the sentries start to patrol |
| Objective: third transmission | The exit moves: the farm is surrounded |

**Cooperation.** The sapper's trap takes the lone patroller on the mill path; the spy sends the officer away from the church so that the marksman can shoot unseen; the infiltrator climbs to the window of the attic and clears it for the operator.

**Engine.** Playable with `reach` objectives for the three places. Better with a `transmit` objective: the ward stays 40 s on the spot, and moving stops it. To verify: whether `relief` can redirect a vehicle.

### 3. Before dawn

**Story.** Lyon, 1943. A comrade is to be shot at six. Find the cell, take the guards' register so that the others are not traced, and be out of the walls before the relief.

**History.** *Prison Montluc* (fr) / *Montluc prison* (en): the Gestapo's prison in Lyon. *André Devigny* (fr, en): a resistance member who escaped from it in 1943. *Un condamné à mort s'est échappé* / *A Man Escaped*, the film drawn from his account. The mission invents its people and its raid.

**Map**, night turning to dawn. An outer wall with a walk, a yard, a block of cells on two levels, the guardhouse, a street with a garage.

**Guards.** 20: 9 sentries, 8 patrollers, 3 officers.

**Team.** Infiltrator, spy, technician, sapper. **Wards**: the comrade, then two other prisoners (optional).

**Original.** Find the register, open the cell, escort the comrade to the street, extract.

**Evolved:**

| Trigger | Warning, then effect |
|---|---|
| Time: 8 min | First relief: the yard patrols change |
| Objective: register taken | The comrade has been moved to the punishment cell (hidden objective) |
| Objective: comrade freed | The other prisoners ask to come (hidden optional escort) |
| Time: 20 min | Dawn: 6 reinforcements, the main gate is no longer an exit |

**Cooperation.** The technician opens the cell block for the infiltrator; the spy in uniform holds the officer of the guardhouse while the sapper cuts the inner fence.

**Engine.** A **deadline** effect which fails a required objective, with its countdown on screen from the start. It goes against [evolved missions](evolved-missions.md), where a missed deadline never loses the mission: to be decided before building. Without it, the last event only makes the way out harder.

### 4. The midnight bridge

**Story.** A gorge in the mountains, autumn. Mine the viaduct, stay out of sight, and blow it when the supply train is on it, not before.

**History.** *Operation Harling* (en): in November 1942 British agents and Greek partisans destroyed the Gorgopotamos viaduct; no French article was found, one is to be chosen. Nod: *Pour qui sonne le glas* / *For Whom the Bell Tolls*, a novel about blowing a bridge in the Spanish war. The train and its hour are invented.

**Map**, night. The viaduct across the middle from west to east, a blockhouse at each end, the stream and its piers below, a camp in the south-west, a wooded ridge to the north.

**Guards.** 19: 8 sentries, 10 patrollers, 1 officer. No vehicle besides the train.

**Team.** Sapper, diver, marksman, infiltrator.

**Original.** Take the timetable in the blockhouse, lay two charges, extract.

**Evolved:**

| Trigger | Warning, then effect |
|---|---|
| Objective: timetable taken | The train is early |
| Objective: first charge laid | An inspection walks the deck: 4 reinforcements |
| Time: 15 min | The train enters the map: blow the bridge now |
| Objective: bridge down | Both ends converge on the ridge, the exit moves downstream |

**Cooperation.** The diver reaches the piers and drowns the sentry of the bank where the sapper lands; the marksman covers them from the ridge; the infiltrator climbs into the blockhouse for the timetable.

**Engine.** The largest 1943 item: a **convoy event** (a vehicle which enters at a given moment and follows a route) and a **detonator** (a charge fired on order, not after its 20 s fuse). The objective fails if the bridge goes without the train.

### 5. Decompression

**Story.** An ore station in the belt. A saboteur of one faction has started to open it to the vacuum, one compartment after another, to start the war the team works to prevent. Take the proof, lead the crew out.

**History.** None: 2350 asks for no references and borrows from no existing work.

**Map.** A ring of six compartments around a hub, joined by airlocks, with a docking arm to the east and open space around it.

**Guards.** 16 of both factions: 6 sentries, 8 patrollers, 2 officers, and 2 drones.

**Team.** Technician, diver, infiltrator, marksman. **Wards**: 5 crew. Wards do not go where the air runs out, so their way must be kept in air.

**Original.** Take the record of the saboteur, escort the crew to the dock, extract.

**Evolved:**

| Trigger | Warning, then effect |
|---|---|
| Objective: record taken | The first compartment is breached |
| Time: 10 min | A second one, on the short way to the dock |
| Zone: the hub | 4 reinforcements in suits |
| Objective: crew safe | The dock is lost: the team leaves through open space |

**Cooperation.** The technician locks the airlocks behind the reinforcements and hacks the drones; the diver goes outside to open the other way in; the marksman's railgun clears a guard behind an inner wall, and the infiltrator cuts the radio of the officer at the dock.

**Engine.** A **breach event** on a named compartment, with its warning, and a check that the wards always keep a way in air. Air supply and air stations give the pressure.

## Engine evolutions

| Evolution | What changes | Used by | Size |
|---|---|---|---|
| None, only proved | Zone and time triggers, escort revealed by an event | 1, 2 | small |
| `transmit` objective | Schema, world, interface, simulated player | 2, optional | small to medium |
| `deadline` effect | Event, countdown, mission lost or objective failed, simulated player | 3 | medium |
| `breach` effect | Event, check of the wards' way, simulated player | 5 | medium |
| `convoy` effect and detonator | Vehicle entering on cue, charge fired on order, simulated player | 4 | large |

All keep recorded games identical, with defaults for older saves, and need the editor and `missions:variant` to know them.

## Suggested order

1. The burnt man: it tests what already exists.
2. The pianist, with the `transmit` objective if the three places feel thin.
3. Before dawn, once the deadline is decided.
4. Decompression, then the midnight bridge.

The simulated player proves that a mission can be won, not that it is fun. A long mission takes it minutes a game.
