# Ideas

What could make the game grow: first the code and the engine, then the missions. Nothing here is decided, and every number is a starting point, to be tuned with the simulated player. Extends [spec.md](spec.md); terms are in [GLOSSARY.md](../GLOSSARY.md), the format in [tools/missions](../tools/missions/README.md).

Status: **built**, **partly**, **open** (proposed, not built), **excluded** (out of scope of the spec).

- [Code and engine](#code-and-engine)
- [Missions](#missions)
- [Writing a new scenario](#writing-a-new-scenario)
- [Order of production](#order-of-production)

# Code and engine

## What missions need

| Evolution | What changes | Needed by | Size |
|---|---|---|---|
| Only to prove | Zone and time triggers, an escort objective revealed by an event, events in an original mission | The burnt man, the pianist, the mining town, the empty camp | small |
| Ward looks and models | See [models](#models) | The hostage rescues | small each |
| `transmit` objective | A ward stays 40 s on a spot, moving stops it | The pianist (optional) | small to medium |
| `deadline` effect | Countdown on screen, required objective failed | Before dawn | medium |
| `breach` effect | A named compartment opens to the vacuum; the wards must keep a way in air | Decompression | medium |
| Wall breach (built) | A `destroy` objective has an optional `opens`, a segment of wall which opens for paths and sight when its charge goes off | The breach at Amiens | medium to large |
| `convoy` effect and detonator (built) | A vehicle enters on cue; a charge fired on order, not after its 20 s fuse | The midnight bridge | large |

Each keeps recorded games identical, with defaults for older saves, and needs the editor, the simulated player and `missions:variant` to know it.

The `deadline` effect is built: its warning is the countdown, and the mission is lost if the objective is not done in time. Only the evolved version of Before dawn uses it.

## Tension

Events have triggers on a zone and on the time elapsed ([events.ts](../src/shared/mission/events.ts)), but the evolved missions only use the objective trigger, and one original mission has events. Reinforcements search and then leave, so a hunt comes in waves.

| Idea | In play | Engine work |
|---|---|---|
| Final hunt: waves after the last objective | The way out becomes a flight | none |
| Three acts on one map | The plan changes twice | none |
| Deadline | Speed against stealth, with a real failure | medium |
| Lasting alert: each alarm or body found hardens the garrison | Mistakes cost without ending the game | medium |
| Enemy marksman to locate | Deadly areas to go round | medium |
| Rising dawn: vision cones grow with time | Pressure without a clock | small to medium |
| Capture instead of death: a fallen specialist is to be fetched | A failure becomes a story | large |
| Hunter: a named officer who follows the team's traces | An opponent to dread | large |

## Other mechanics

| Theme | Ideas | Status |
|---|---|---|
| Traces | Doors left open; cut fences, disabled alarms or missing objects noticed on the next round | open |
| Senses | Light and shadow, lamps to shoot; cover noise from a train, a bell, a generator | open |
| Power | Cutting it at a fuse box ([specialists.md](specialists.md)) | open |
| Guards | Holding one at gunpoint, false orders, bait, questioning an officer | open |
| Environment | Crates or crane loads as accidents, parked vehicles as diversions | open |
| Crowds | Passers-by who flee, witness or get killed ([crowds.md](crowds.md)) | open |
| Objectives | Photograph instead of take, delayed sabotage | open |
| Optional objectives | Nobody killed, never seen, under a time | partly: only `quiet` |
| Preparation | Equipment chosen before the mission | open |
| 2350 | A rover driven by guards, the sound of ventilation ([era-2350.md](era-2350.md)) | open |
| Dogs, searchlights, microphones, boats, driving | | excluded |

## Interface and structure

| Idea | Status |
|---|---|
| Simpler use of plans (`TODO.md`) | open |
| Better faces (`TODO.md`) | open |
| A campaign whose missions follow each other | excluded |
| Sharing missions between players | excluded |

# Missions

## Writing a new scenario

The reference is **Opération Walkyrie** ([definition](../tools/missions/definitions/valkyrie.json)), the mission found most pleasant to play. What makes it work, to be repeated:

- **About 30 minutes** by hand. The simulated player took 11 min 23 s on it ([playtest](playtest.md)), so aim at 9 to 12 min for it. A first guess, to be confirmed by playing.
- **2 to 5 objectives** counting the optional one, in one chain: each gives the key to the next (an item, a uniform, a door, a way).
- **Distinct stages**, 3 or 4. Each has its own part of the map, closed by a fence, a wall, water or a road, its own obstacle and its own leading specialist. A stage done is not crossed again, or is crossed differently.
- **A puzzle**: at each stage the obvious way fails for a reason seen on the map (a dog, a lock, an officer, no shadow of cover). One answer is given by the abilities, and another may exist.
- **Fair clues**: the context hints at the answer without stating it (the cook keeps meat, and talks of moving the meeting). The wooden hut is on the map long before it matters.
- **One twist**, past the middle, which moves the goal to a place already seen. Never a new map to learn at the end.
- **A finale which is prepared**: lay, place or open something, then wait for the moment (an awaited guard, a countdown), and leave by another side.
- **An optional objective which helps** rather than decorates (more steaks).
- **Never stuck**: a spent supply can be found again, or a second way exists. A failure is understood at once.
- **Calm places** between stages, where to stop, look and save.

Limits of the format: 80 × 60 cells, 6 specialists (4 or 5 is enough), 25 guards (35 with `maxGuards`), 8 dogs, ward groups of 10 (6 for the proof), 30 passers-by, 6 reinforcements a call. No camera nor drone in 1943, no vehicle in 2350.

Do not rest a puzzle on what the simulated player cannot do: talking, traps, grenades, diving. It knifes, stuns, hides, takes uniforms, snipes, drowns, disables, cuts, charges, throws steaks and escorts. Wards neither swim nor climb.

A scenario here gives: story, history, map, team, guards, objectives, a table of stages (obstacle, clue, answer), the twist, what the evolved version adds, and what is to check. Then follow [mission production](mission-production.md).

## Rules for every mission

- Every new mission is an original and its [evolved version](evolved-missions.md).
- Real events, invented mission: no real person is a ward, a guard or a specialist.
- Briefing, context and names in French and English, each written for itself. The context is a fictional document of the time.
- 25 guards and 80 × 60 cells at most. No camera in 1943.
- Accepted when the simulated player wins it with every ward safe, `missions:review` is read, and it has been played by hand. That proves it can be won, not that it is fun.

People led to safety are **wards**:

- A group holds 1 to 10, who follow in file, never split, neither swim nor climb, and take stairs and ladders.
- A tied group is freed by whoever takes it in charge (3 s instead of 1 s). A locked door is opened by the technician.
- A disguise does not cover them. Guards shoot them only when no specialist is in sight.
- The simulated player wants every spot safe while the whole file passes: groups of 6 at most.

A charge destroys only the target of a `destroy` objective. A vehicle cannot be stopped nor boarded.

## Overview

| Mission | Id | Era | Team | Guards | Engine work | Status |
|---|---|---|---|---|---|---|
| **Long missions** | | | | | | |
| The burnt man | `burnt-man` | Cold War | 4 | 18 + 4 | none (no escort objective by event, see below) | built |
| The pianist | `pianist` | 1943 | 4 | 16 + 1 | `passing` escort (no `transmit`, see below) | built |
| Before dawn | `montluc` | 1943 | 4 | 20 + 3 | deadline | built |
| The midnight bridge | `midnight-bridge` | 1943 | 4 | 19 + 4 | convoy, detonator | built |
| Decompression | | 2350 | 4 | 16 + 3 | breach effect | open |
| **Hostage rescues** | | | | | | |
| The van in Lyon | `lyon-van` | 1943 | 3 | 9 | looks | built |
| The twentieth convoy | `twentieth-convoy` | 1943 | 4 | 16 | looks | built |
| The breach at Amiens | `amiens-breach` | 1943 | 4 | 18 + 2 | wall breach | built |
| Under the arsenal | `warsaw-arsenal` | 1943 | 4 | 14 | looks | built |
| The camp past the paddies | `rice-field-camp` | 1943 | 5 | 12 + 2 | looks | built |
| The ambassador's guests | `ambassador-guests` | Cold War | 3 | 15 | looks, items | open |
| The tunnel on Bernauer Strasse | `bernauer-tunnel` | Cold War | 4 | 18 | looks | open |
| The mining town | `mining-town` | Cold War | 5 | 22 | looks | open |
| The empty camp | `empty-camp` | Cold War | 4 | 20 | looks | open |
| **Puzzle missions** | | | | | | |
| The ear on the cliff | `cliff-radar` | 1943 | 4 | 19 | none | open |
| The second coffin | `second-coffin` | 1943 | 4 | 14 + 2 | none | built |
| On the rocks | `stranded-submarine` | Cold War | 4 | 20 | none | open |
| Lot forty-seven | `lot-47` | 2020s | 4 | 19 | none | open |
| Quarantine | `quarantine` | 2350 | 4 | 18 | looks | open |

For the long missions, guards read as original + added by the evolved version, and reinforcements come on top.

## Long missions

Six to nine objectives each. Their four or five events are more than the two [evolved missions](evolved-missions.md) asks for, which the format accepts.

### The burnt man (*L'homme brûlé*)

- **Story.** Warsaw, a winter night. A staff officer who has copied the plans of his own army for years is about to be arrested. Bring him and his film out before the city closes. His flat is already watched, which nobody told the team.
- **History.** *Ryszard Kukliński* (fr, en), a Polish colonel who passed Warsaw Pact plans to the CIA and was taken out in 1981. Nod: *L'Espion qui venait du froid* / *The Spy Who Came in from the Cold*. Gordievsky is already used by `helsinki-train`.
- **Map**, 80 × 56, night, snow. His block and courtyard west (flat on level 1), a tram depot in the middle, the river quay south, a freight yard north-east. Ways out: a car behind the church, the quay, the yard.
- **Guards.** 6 sentries, 9 patrollers, 2 officers, 1 car with its driver, 1 camera at the depot.
- **Team.** Infiltrator, spy, technician, marksman. **Ward**: the officer.
- **Original.** Reach the flat, take the film, escort him to the car, extract.
- **Cooperation.** The technician opens the flat and blinds the depot camera for the spy; the spy holds the officer of the checkpoint while the infiltrator takes the ward across; the marksman shoots the guard on the depot roof.

| Trigger of the evolved version | Effect |
|---|---|
| Zone: the stairs of the block | The flat is watched: two patrols change |
| Objective: film taken | The car is seized: meet at the quay (hidden escort objective, extraction moves) |
| Zone: the depot | 4 reinforcements |
| Objective: officer safe | Final hunt: 6 reinforcements, the exit moves to the yard |

As built: wards stay where they are once safe and count for any escort objective of their group, so the car event reveals a `take` objective on the quay instead of an escort, and moves the exit there. The spy does not hold the officer: the simulated player does not talk, so the officer is knifed and the spy takes the uniform.

### The pianist (*Le pianiste*)

- **Story.** Occupied France, spring 1943. London waits for three messages, each to be sent from a different place while the enemy takes bearings.
- **History.** *Noor Inayat Khan* (fr, en), first woman wireless operator of the SOE in France, executed at Dachau. *Radiogoniométrie* / *Direction finding* (fr, en).
- **Map**, 72 × 60, dusk. Market square and church, a mill on a stream, a farm, hedged lanes.
- **Guards.** 5 sentries, 9 patrollers, 1 officer, a direction-finding truck with driver and passenger.
- **Team.** Infiltrator, spy, sapper, marksman. **Ward**: the operator.
- **Original.** Bring the operator to the attic, the mill and the barn, take the codes, extract.
- **Cooperation.** The sapper's trap takes the patroller of the mill path; the spy sends the officer from the church for the marksman to shoot; the infiltrator clears the attic through its window.
- **Engine.** `reach` objectives are met by specialists only, and a ward in an escort zone could not leave it: a `passing` escort objective was added. `relief` does not redirect a vehicle.

| Trigger of the evolved version | Effect |
|---|---|
| Objective: first transmission | The truck drives to the north quarter |
| Objective: second transmission | 4 reinforcements at the mill, patrols close on the square |
| Time: 12 min | Curfew: the sentries start to patrol |
| Objective: third transmission | The farm is surrounded, the exit moves |

As built: a jeep stands for the truck; the first event moves two foot patrols north; the curfew falls at 5 min; the officer is knifed and the spy takes the uniform; a sentry added by the evolved version watches the code book. The evolved game is only 1.1 times as long as the original.

### Before dawn (*Avant l'aube*)

- **Story.** Lyon, 1943. A comrade is to be shot at six. Find the cell, take the guards' register so that the others are not traced, and leave before the relief.
- **History.** *Prison Montluc* (fr) / *Montluc prison* (en). *André Devigny* (fr, en), who escaped from it in 1943. *Un condamné à mort s'est échappé* / *A Man Escaped*, the film drawn from his account.
- **Map**, 64 × 56, night to dawn. Outer wall with its walk, yard, cells on two levels, guardhouse, street with a garage.
- **Guards.** 9 sentries, 8 patrollers, 3 officers.
- **Team.** Infiltrator, spy, technician, sapper. **Wards**: the comrade, then two prisoners (optional).
- **Original.** Find the register, open the cell, escort the comrade to the street, extract.
- **Cooperation.** The technician opens the cell block for the infiltrator; the spy holds the officer of the guardhouse while the sapper cuts the inner fence.
- **Engine.** Deadline, in the evolved version only: 15 minutes.

| Trigger of the evolved version | Effect |
|---|---|
| Time: 8 min | First relief: the yard patrols change |
| Objective: register taken | The comrade has been moved to the punishment cell |
| Objective: comrade freed | The other prisoners ask to come (optional escort) |
| Time: 20 min | Dawn: 6 reinforcements, the main gate is no longer an exit |

### The midnight bridge (*Le pont de minuit*)

- **Story.** Mountains, autumn. Mine the viaduct, stay out of sight, and blow it when the supply train is on it.
- **History.** *Operation Harling* (en), the destruction of the Gorgopotamos viaduct in November 1942; a French article is still to be chosen. Nod: *Pour qui sonne le glas* / *For Whom the Bell Tolls*.
- **Map**, 80 × 48, night. The viaduct west to east, a blockhouse at each end, the stream and piers below, a camp south-west, a wooded ridge north.
- **Guards.** 8 sentries, 10 patrollers, 1 officer.
- **Team.** Sapper, diver, marksman, infiltrator.
- **Original.** Take the timetable in the blockhouse, lay two charges, extract.
- **Cooperation.** The diver reaches the piers and drowns the sentry of the bank where the sapper lands; the marksman covers from the ridge; the infiltrator climbs into the blockhouse.
- **Engine.** Convoy and detonator. The objective fails if the bridge goes without the train.

| Trigger of the evolved version | Effect |
|---|---|
| Objective: timetable taken | The train is early |
| Objective: first charge laid | An inspection walks the deck: 4 reinforcements |
| Time: 15 min | The train enters the map: blow the bridge |
| Objective: bridge down | Both ends converge on the ridge, the exit moves downstream |

As built: the original keeps the 20 s fuse and has no train; the evolved version puts both piers on a detonator, and firing without the train loses the mission. The viaduct is a deck over the stream on one level, with no alarm box. The first event moves a patrol, the train comes at 150 s. Three guards added by the evolved version each watch an objective which one specialist alone can clear, and the diver swims in from the south. Simulated player: original 3 of 4 steady games and 6 of 6 sloppy ones, evolved 4 of 4 and 6 of 6; the removal proof holds. The evolved game is only 1.1 times as long as the original.

### Decompression (*Décompression*)

- **Story.** An ore station in the belt. A saboteur opens it to the vacuum, compartment after compartment, to start the war the team works to prevent. Take the proof, lead the crew out. No historical reference in 2350.
- **Map**, 64 × 48. Six compartments in a ring around a hub, joined by airlocks, a docking arm east, open space around.
- **Guards.** 6 sentries, 8 patrollers, 2 officers of both factions, 2 drones.
- **Team.** Technician, diver, infiltrator, marksman. **Wards**: 5 crew, who need air all the way.
- **Original.** Take the record of the saboteur, escort the crew to the dock, extract.
- **Cooperation.** The technician locks airlocks behind the reinforcements and hacks the drones; the diver opens the other way in from outside; the marksman's railgun clears a guard behind an inner wall; the infiltrator cuts the radio of the dock officer.
- **Engine.** Breach effect.

| Trigger of the evolved version | Effect |
|---|---|
| Objective: record taken | The first compartment is breached |
| Time: 10 min | A second one, on the short way to the dock |
| Zone: the hub | 4 reinforcements in suits |
| Objective: crew safe | The dock is lost: the team leaves through open space |

## Hostage rescues

Their evolved versions are still to be designed, but for those already built.

### The van in Lyon (built)

Lyon, autumn 1943. Free 4 resistance members, tied behind a prison van stopped at a crossroads, and lead them to a baker's yard before the relief column. After *Raymond Aubrac*'s escape of October 1943.

### The twentieth convoy (built)

Belgium, April 1943. A red lamp stops a deportation train; open three wagons and lead 17 people (6, 6, 5) into the wood. All three are required, and the [recorded game](../src/playtest/twentieth-convoy.test.ts) saves all of them. A real persecution: no swastika nor camp imagery, no joking reply, no loot line. As built: the second wagon opens south, a motorcycle runs by the wood, two reliefs, no alarm nor reinforcements. Simulated player: 4 of 4 steady games, 1 of 6 sloppy ones. Reference: *Attack on the twentieth convoy* / *Convoi no 20 du 19 avril 1943*.

### The breach at Amiens

- **Story.** Amiens, February 1944, midday snow. Blow the outer wall, open two wings and lead the prisoners out while the garrison eats.
- **Map**, 60 × 44. Walled prison: two cell wings in a cross, mess south, gatehouse east, weak wall north-west, trucks across the road.
- **Wards.** 5 and 4 resistance members, each behind a locked door.
- **Guards.** 8 in the mess, 2 per wing, 2 at the gate, 2 in the yard, 4 on the road, a half-track. 2 alarms, 5 reinforcements.
- **Objectives.** Blow the wall, bring both wings to the trucks; optional: the register.
- **Team and way.** Sapper, technician, marksman, infiltrator. Open the wings silently first, blow the wall last: the blast wakes everything.
- **Engine.** Wall breach.
- **As built.** The marksman shoots the sentry of a tower, the technician opens a side door and both wings, the sapper cuts a fence and blows the wall from inside. The wings meet the mess in a cross, and the register lies in the registry, off the way of the won game. The blast is heard within 20 cells: the road and the yards, not the mess. Locked doors keep their usual drawing, without a `cell-door`. Evolved version: entering the west wing reveals a list to take in the guardroom; the blast brings 4 reinforcements to the gate and locks the side door again; the second wing safe, 2 more come to the road and the exit moves north. Simulated player: original 4 of 4 steady games and 3 of 6 sloppy ones, evolved 2 of 4 and 3 of 6; the removal proof holds. The evolved game is only 1.1 times as long as the original.
- **History.** *Operation Jericho* / *Opération Jéricho*: the RAF bombed this prison to open it, and many prisoners died. Context: a page of a warder's order book.

### Under the arsenal

- **Story.** Warsaw, March 1943. A prison van has stopped before the old arsenal. Get the prisoners out; one can barely walk.
- **Map**, 52 × 40, day. The arsenal front north, a wide street, a standing tram, passers-by, a courtyard reached by a passage south-west.
- **Wards.** 5 resistance members, tied.
- **Guards.** 4 at the van, 1 officer, 4 in the street, 2 at the tram, 3 at a far post, a jeep with a passenger looking back. 1 alarm, 4 reinforcements.
- **Objectives.** The five to the courtyard; optional: the interrogation file.
- **Team and way.** Infiltrator, spy, sapper, marksman. Approach in the crowd, cut the courtyard fence, leave in the jeep's blind time.
- **Crowd.** Passers-by hide the wards as they hide the team ([crowds.md](crowds.md)), a second crowd passing by the van.
- **As built.** The `resistant` look and the `tram` stand in; the file lies by the van. The won game uses the sapper and the infiltrator only: the spy takes the file and the marksman does nothing. Simulated player: 3 of 4 steady games, 1 of 6 sloppy ones. The evolved version has no marksman; the simulated player does not win it, its recorded game was played by hand.
- **History.** *Operation Arsenal* / *Opération Arsenal*, 26 March 1943; *Jan Bytnar*, the friend they came for. Context: a scout's notebook.

### The camp past the paddies (built)

- **Story.** Luzon, January 1945, night. Bring the sick prisoners of a camp to ox carts at the river.
- **Map**, 80 × 56. Paddies and dikes, a road with a ditch, bamboo camp north-east with three barracks, a hospital hut, four watchtowers and wire.
- **Wards.** Three groups of 6 prisoners of war.
- **Guards.** 6 sentries, 8 patrollers, 1 officer, 7 in quarters, a half-track and a jeep. 2 alarms, 6 reinforcements.
- **Objectives.** Each group to the carts; optional: destroy the radio mast.
- **Team and way.** Infiltrator, marksman, sapper, spy, technician. Two gaps in the wire, two tower sentries shot, three escorts along the dike.
- **Risk.** The longest walk: minutes a game to prove. Shrink the approach first.
- **As built.** 60 × 44, the carts west of the camp instead of a long walk. The marksman shoots the two western tower sentries, the sapper cuts the wire, the technician opens the three barracks, the groups cross one at a time. No hospital hut: the third group is in a barrack. Half-track parked, 3 reinforcements. The evolved version has neither spy nor marksman: two sentries inside the camp, a list to take once inside, and the carts move north after the sick bay.
- **History.** *Raid at Cabanatuan* / *Raid de Cabanatuan*, 30 January 1945. Context: a letter on the back of a ration label.

### The ambassador's guests

- **Story.** Tehran, January 1980. Fetch the passports Ottawa sent, bring six diplomats out of two Canadian households and get them to the cars. Nobody must fire.
- **Canada at the centre.** Texts and names tell what Canadians did; the history note says plainly that the six are Americans, and no other role is told or staged.
- **Map**, 66 × 46, night. Walled quarter: ambassador's house north-west, the Sheardowns' east, the embassy south with the cars.
- **Wards.** 2 and 4 diplomats, free.
- **Guards.** 15 militiamen and officer, a door-to-door search party, a jeep and a pickup. 1 alarm, 4 reinforcements.
- **Objectives.** Take the passports, bring both groups to the cars; optional: the entry stamp.
- **Team and way.** Spy, technician, infiltrator. Open the bag room, stun a lone militiaman, draw the posts away, use the back lanes.
- **History.** *Canadian Caper* / *Subterfuge canadien*; *John Sheardown*. Context: the diary of an invented embassy secretary.

### The tunnel on Bernauer Strasse

- **Story.** Berlin, October 1964. A tunnel comes up in an outhouse in the East, and the family waiting for tonight does not know that the password was sold.
- **History.** *Tunnel 57*, 3 and 4 October 1964; *Berlin Wall* / *Mur de Berlin*. Context: a courier's slip, which gives a house number, says that the corner lamp is on the same line as the camera, and that the officer smokes in the yard.
- **Map**, 72 × 48, night. Bakery and its oven west, death strip and Wall in the middle, the tunnel under them; in the East a backyard, a tenement of two levels and the street with its guard post.
- **Team.** Spy, infiltrator, technician, marksman. **Wards**: a family of 5, then the courier, tied.
- **Guards.** 18: strip patrols, two street pairs, a corner post, a plain-clothes officer, a jeep, 2 cameras.
- **Objectives.** Take the list of the informer; bring the family to the bakery; bring the courier to the bakery.

| Stage | Obstacle | Answer |
|---|---|---|
| 1. The outhouse | The exit of the tunnel is watched by a camera | The technician goes out first and blinds it from behind |
| 2. The officer's yard | The list, which names the flat of the courier, is on the officer | The infiltrator takes the officer out of sight of the corner, the spy takes the coat |
| 3. The family | Five people, a lit street, a corner post | The marksman shoots the corner sentry while the jeep is away; the family crosses in one file |
| 4. The courier | Twist below | The technician opens the back door of the post; back to a tunnel now watched from the yard |

- **Twist.** Family safe: a radio message says that the courier has been arrested and is held in the corner post, just passed. Escort objective revealed.
- **Evolved.** List taken: a patrol now passes the outhouse. Courier freed: 4 reinforcements at the outhouse, the exit moves to the checkpoint side.
- **To check.** A tunnel is a roofed corridor two cells wide: a file of 6 must pass it.

### The mining town

- **Story.** Shaba, May 1978. Rebels hold a copper town and paratroopers land at dawn. The hospital will not leave without its patients, and the road is mined by those who hold the town.
- **History.** *Battle of Kolwezi* / *Bataille de Kolwezi*. Context: a nurse's duty log, which notes that the guard dogs of the company have not been fed.
- **Map**, 80 × 60, dusk. The pit in the middle, which cannot be crossed by wards; company offices north, mission hospital south, rebel depot east, school west. Only two ways round the pit.
- **Team.** Sapper, infiltrator, marksman, technician, handler. **Wards**: 6 nurses and patients, 4 engineers, tied.
- **Guards.** 22 rebels: three posts, patrols of two, an officer with followers, two pickups, 3 dogs, 3 alarms. Townspeople walk the market.
- **Objectives.** Take the plan of the mines; bring the engineers to the school; bring the hospital to the school; optional: the steaks of the company canteen.

| Stage | Obstacle | Answer |
|---|---|---|
| 1. The depot | The plan is in a locked hut, with dogs | Steaks, then the technician |
| 2. The offices | The engineers are upstairs, the stairs face the officer | The infiltrator climbs in; the marksman shoots the officer once the followers are away |
| 3. The market | Four wards cross the open square | Cover of the passers-by, one round of the crowd at a time |
| 4. The hospital | Its only way out is the southern road, held by a post and a pickup | The sapper blows the fuel of the depot, seen in stage 1: the post and the pickup crew go to look |

- **Twist.** Engineers safe: they say that the southern road is mined past the post, and the file must go by the conveyor gallery of the pit, shown on the plan.
- **Evolved.** Depot entered: the dog round changes. Engineers safe: 6 reinforcements from the east, the school is no longer the exit, the team leaves by the airstrip track north-west.
- **Tone.** More African than European civilians died there: the context says so, and no townsperson is scenery to be shot at.
- **To check.** That a blast really draws the guards away long enough for the file; if not, the pickup driver is a target of the marksman.

### The empty camp

- **Story.** North Vietnam, November 1970, night. The cells are open and cold. The prisoners have been moved, and not far: somebody here knows where.
- **History.** *Operation Ivory Coast* / *Raid de Son Tay*, 21 November 1970. Context: scratches copied from a cell wall, counting the days and the strokes of a bell "across the water, from where the rice is kept".
- **Map**, 76 × 56. Compound with its towers west, a river with a guarded footbridge and a ford, village in the south with a bell, a farm with barn and cellar east. The farm is visible from the start, across the river.
- **Team.** Infiltrator, marksman, diver, technician. **Wards**: two groups of 4 prisoners, tied.
- **Guards.** 20: 6 in the compound, 4 on bridge and bank, 10 at the farm, 1 jeep; 1 alarm a site.
- **Objectives.** Reach the cell block; take the transfer order; bring both groups to the landing point; optional: the camp's log.

| Stage | Obstacle | Answer |
|---|---|---|
| 1. The compound | Two towers cross their sight on the only gate | The marksman shoots one, the infiltrator climbs the wall on that side |
| 2. The river | The bridge is lit and held | The diver drowns the sentry of the far bank, the infiltrator follows by the bridge |
| 3. The farm | Barn and cellar both locked, one alarm | The technician takes the alarm first, which is why the technician must cross: the jeep's blind time |
| 4. The way back | Wards do not swim | Silence the bridge from the farm side, behind, which was impossible from the west |

- **Twist.** Cell block reached: empty. The transfer order, in the commander's office, reveals both escort objectives and moves the extraction to the fields east.
- **Evolved.** Order taken: the jeep's road gets a foot patrol, `relief` of two men to the ford. First group out: 4 reinforcements at the compound, which the second file must not go near.
- **To check.** Whether the map shows the groups before the message; that the bridge can be cleared from the east only.

## Puzzle missions

Built on [Writing a new scenario](#writing-a-new-scenario). All are open, and none needs engine work as far as the format says.

### The ear on the cliff (*L'oreille de la falaise*)

- **Story.** Channel coast, February 1942. A new radar stands above a villa. London wants its heart, not its ruin, and the boat will not wait.
- **History.** *Operation Biting* / *Opération Biting*, the raid on Bruneval. Context: the letter of a farm girl about the soldiers billeted with them.
- **Map**, 72 × 56, night, snow. Farm south-east where the garrison sleeps, villa and radar on the cliff, a gully down to the beach.
- **Team.** Technician, infiltrator, sapper, diver. **Guards.** 19.
- **Objectives.** Take the code book in the villa; take the part of the radar; destroy the beach machine gun post; optional: the technician's notes.
- **Stages.** The farm (wire and dogless sentries: the sapper cuts where the hedge hides it) → the villa (locked study, officer) → the radar (alarm box to disable before the part is touched) → the beach (the post faces the gully: the diver swims round and takes it from the sea).
- **Twist.** Part taken: a lamp on the cliff, the way down by the gully is held. The beach is reached by the cliff stairs passed on the way up.
- **Evolved.** Villa entered: the farm wakes, two patrols change. Post destroyed: 5 reinforcements from the farm.

### The second coffin (*Le second cercueil*) (built)

- **Story.** A French town, 1943. A wounded airman hides in the hospital, and the only thing that leaves town unsearched tomorrow is a funeral.
- **History.** *Escape and evasion lines* / *Réseau Comète*. Context: the register of an undertaker.
- **Map**, 64 × 56, day. Hospital, undertaker's yard, church square with its market, checkpoint on the bridge, cemetery across.
- **Team.** Spy, infiltrator, technician, marksman. **Wards**: the airman, then the undertaker's family of 3. **Guards.** 18.
- **Objectives.** Take the death certificate; take the stamp at the Kommandantur; bring the airman to the cemetery; bring the family there.
- **Stages.** The hospital (locked ward) → the Kommandantur (the spy needs an officer's coat, taken in the alley behind the café) → the square (the procession is a crowd: walk in it) → the checkpoint (its officer sees through the crowd).
- **Twist.** Airman at the cemetery: the undertaker has been denounced; go back for the family while the procession returns.
- **Evolved.** Stamp taken: the officers change rounds. Family taken in charge: the bridge closes, the exit moves to the towpath.
- **As built.** 64 × 56, 14 guards, the items `documents` and `briefcase` stand for the certificate and the stamp. The infiltrator knifes the captain behind the café, the spy takes the coat and the stamp, the technician opens the registry, the marksman shoots a sentry of the cemetery, the infiltrator knifes the checkpoint and leads the airman, then the family, whose escort is revealed by the airman reaching the cemetery. A procession walks the square. The evolved version has no marksman, who could not be made necessary: a sentry in the Kommandantur and one in the cemetery, the officers change rounds after the stamp, the towpath replaces the extraction and 3 reinforcements come once the family is safe. Simulated player: original 3 of 4 steady games and 4 of 6 sloppy ones, 8 min 34 s; evolved 3 of 4 and 1 of 6, 8 min 27 s; the removal proof holds. The evolved game is no longer than the original.

### On the rocks (*Sur les rochers*)

- **Story.** Baltic coast, October 1981. A submarine which should not be there has run aground in a neutral bay. Its log must be read before the tugs come.
- **History.** *Soviet submarine S-363* (en), the "Whisky on the rocks" affair. Context: the radio log of a fisherman.
- **Map**, 80 × 56, night. Islets, the hull on the rocks, a trawler used as a command post, a fishing hamlet, footbridges.
- **Team.** Diver, spy, technician, marksman. **Guards.** 20.
- **Objectives.** Take the boarding list on the trawler; take the log aboard; bring the defecting radio officer to the boathouse; optional: the reading of the dosimeter.
- **Stages.** The hamlet → the trawler (reached by water, its searchman drowned) → the hull (officers only: spy in uniform) → the footbridge back with a ward who cannot swim.
- **Twist.** Log taken: the tugs arrive early, the officer to fetch is taken to the trawler, already visited and now manned again.
- **Evolved.** Trawler boarded: lock of the chart room rearmed. Officer taken in charge: 4 reinforcements on the footbridge.

### Lot forty-seven (*Lot quarante-sept*)

- **Story.** Geneva, today. A stolen manuscript is sold at auction tonight. Exchange it for the copy before the hammer falls, and leave with nobody the wiser.
- **History.** *Looted art* / *Spoliation d'œuvres d'art*. No real person nor house. Context: a catalogue note annotated by a porter.
- **Map**, 60 × 48, two levels. Saleroom full of guests, cellar strongroom, security office, loading dock.
- **Team.** Spy, infiltrator, technician, sapper. **Guards.** 19, 5 cameras, 1 drone over the dock.
- **Objectives.** Take a badge at the dock; take the manuscript; lay the smoke charge on the generator; optional: the buyer's ledger.
- **Stages.** The dock (drone: wait under roofs) → the security office (blind the cameras one at a time) → the strongroom (the lot has left it) → the saleroom.
- **Twist.** Strongroom opened: the lot went up early. It is taken in the saleroom, among the guests, once the charge on the generator, seen at the dock, draws the room's guards.
- **Evolved.** Office reached: alarm rearmed later. Manuscript taken: the dock closes, leave by the terrace.
- **To check.** An item cannot be moved by an event: the twist is two `take` objectives, the second hidden. A copy left behind is only told.

### Quarantine (*Quarantaine*)

- **Story.** A station of the outer belt. The infirmary is sealed for a fever which nobody has, and those inside are witnesses.
- **History.** None (2350). Context: a cleaner's maintenance ticket, which says that the door of the cold room has no record and that the guards never check it.
- **Map**, 64 × 48, under a dome: wards are refused where there is a vacuum or an airlock. Ring of compartments: dock, quarters, security, infirmary, cold room.
- **Team.** Technician, spy, infiltrator, marksman. **Wards**: 5 patients. **Guards.** 18 of two factions, 2 drones.
- **Objectives.** Take the medical record; take the key of the seal in security; bring the patients to the ship.
- **Stages.** The dock (drones, waited for under roofs) → security (the spy in the uniform of the other faction) → infirmary (locked doors, opened by the technician behind the patrols) → the ring back, the marksman's railgun clearing a guard behind an inner wall.
- **Twist.** Record taken: the dock is sealed, the ship moves to the other end of the ring, by the cold room.
- **Evolved.** Security entered: one lock rearmed. Patients out: 4 reinforcements.
- **To check.** That two factions give the spy a real choice of uniform.

## Models

Written in TypeScript in `tools/props/models`, built with `npm run models`. Furniture has a row in `CATALOG` (footprint, cover), a vehicle a row in `VEHICLES`, an item joins `ITEMS`. The Cold War version of a name ends in `-cold-war`.

A ward look is a person model with the joints of `captive`, shared by a whole group; several drawings (`VARIANTS`) avoid files of clones. `resistant` and `deportee` came with the built missions. Sizes are width × length in cells, then cover.

| Mission | Looks and items | Furniture and vehicles |
|---|---|---|
| Amiens | | `cracked-wall` 3×0.6, 2.6; `wall-rubble` 3×1.4, 0.6; `prison-gate` 4×0.6, 0; `mess-table` 2.7×1, 0.8 |
| Arsenal | | `arsenal-front` 6×0.8, 3; `tram-1940` 2.3×8, 2.5 (or `tram`); `handcart` 1×2, 0.9; `shop-sign-post` 0.3×0.3, 0 |
| Paddies | `prisoner-of-war` | `watchtower` 2.2×2.2, 2.6; `bamboo-barrack` 4×3, 2.8; `ox-cart` 1.6×3.4, 1.0; `buffalo` 1×2.2, 1.1; `dike` 3×1, 0.6 |
| Ambassador | `diplomat`, items `passports`, `stamp` | `canada-flag` 0.4×0.4, 0; `embassy-car-cold-war` 1.8×3.9, 1.3; `diplomatic-bag` 1×0.5, 0.4; `courtyard-pool` 3×2, 0; `scrabble-table` 1.8×1.8, 0.7 |
| Bernauer | `civilian-70s` | `berlin-wall` 4×0.6, 2.8; `bakery-oven` 2.4×1.6, 1.6; `outhouse` 2×2, 2.4; `tunnel-props` 2×0.3, 0; `border-watchtower-cold-war` 2.4×2.4, 2.8 |
| Mining town | `expatriate` | `colonial-villa-porch` 4×1.2, 2.6; `mango-tree` 1.2×1.2, 2.8; `jacaranda` 0.4×0.4, 0; `ore-wagon-cold-war` 2.2×6.9, 2.0; `headframe` 3×3, 0; school board: `board` |
| Empty camp | | `tiger-cell` 2×1.5, 1.6; `footbridge-rail` 4×0.3, 0.6; `rice-barn` 3.8×3.2, 2.9 (or `stilt-house`); `cellar-hatch` 1.2×1.2, 0 |

## Other sources of missions

- Operation Bruneval, then a 1914–1918 era.
- Resistance and operations in China, Algeria, Iraq, Spain, Afghanistan, Ukraine, Venezuela, Greece, Chile, Poland and Tibet.

# Order of production

1. **No engine work**: the burnt man first, as the test of zone and time triggers; then the ambassador's guests, under the arsenal, the pianist.
2. **Long files, the hardest to prove**: the mining town, the tunnel, the camp past the paddies.
3. **Events in an original**: the empty camp.
4. **New engine work**: before dawn, the midnight bridge and the breach at Amiens (built), decompression.
5. **Puzzle missions**: the empty camp and the ear on the cliff first, without wards in long files; then on the rocks, the mining town and quarantine.
