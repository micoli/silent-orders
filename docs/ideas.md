# Ideas

What could make the game grow: first the code and the engine, then the missions. Nothing here is decided, and every number is a starting point, to be tuned with the simulated player. Extends [spec.md](spec.md); terms are in [GLOSSARY.md](../GLOSSARY.md), the format in [tools/missions](../tools/missions/README.md).

Status: **built**, **partly**, **open** (proposed, not built), **excluded** (out of scope of the spec).

- [Code and engine](#code-and-engine)
- [Missions](#missions)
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
| The mining town | `mining-town` | Cold War | 5 | 22 | looks, events | open |
| The empty camp | `empty-camp` | Cold War | 4 | 19 | looks, events | open |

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

- **Story.** Berlin, October 1964. Students have dug from a bakery to an outhouse in the East. Bring the waiting families through.
- **Map**, 72 × 40, night. Tenements and backyard east, death strip and Wall, bakery west; the tunnel is a roofed corridor two cells wide.
- **Wards.** Groups of 4, 5 and 5 in three flats.
- **Guards.** 18: strip patrols, two street pairs, a corner post, a plain-clothes officer, a jeep, 2 cameras. 2 alarms, 5 reinforcements.
- **Objectives.** Each family to the bakery; optional: the courier's list.
- **Team and way.** Spy, infiltrator, technician, marksman. Distract the corner, take the officer, blind the camera, cross one family at a time.
- **History.** *Tunnel 57*, 3 and 4 October 1964; *Berlin Wall* / *Mur de Berlin*. Context: a slip with a password and a house number.

### The mining town

- **Story.** Shaba, May 1978. Rebels hold a copper town and paratroopers land tomorrow. Gather three houses of foreigners at the school tonight.
- **Map**, 80 × 60, dusk. Villas east, mission hospital south, company offices north, around the pit; school west.
- **Wards.** 6 (villa), 5 (hospital), 4 (offices, tied).
- **Guards.** 22 rebels: three posts, patrols of two, an officer with followers, two pickups and a jeep. 3 alarms, 6 reinforcements.
- **Objectives.** Each house to the school; optional: destroy the fuel.
- **Team and way.** Sapper, spy, infiltrator, marksman, technician. A charge at the fuel dump draws patrols north while the hospital leaves.
- **Event.** At 6 min, reinforcements search around the villas; dropped if the proof cannot hold.
- **Tone.** More African than European civilians died there: the context says so, and townspeople walk the streets.
- **History.** *Battle of Kolwezi* / *Bataille de Kolwezi*. Context: a nurse's duty log.

### The empty camp

- **Story.** North Vietnam, November 1970, night. The cells of the camp are open and cold: the prisoners have been moved, and not far.
- **Map**, 76 × 56. Compound west, a river with a footbridge and a ford, a farm with cellar and barn east.
- **Flow.** Reach the cell block; an event then reveals two escort objectives at the farm and moves the extraction east. Optional: the camp's log.
- **Wards.** Two groups of 4 prisoners of war, tied, at the farm from the start.
- **Guards.** 5 in the compound, 4 on road and bridge, 10 at the farm, a jeep. 1 alarm per site, 4 reinforcements.
- **Team and way.** Infiltrator, marksman, diver, technician.
- **To check.** An original with events builds, saves, reloads and is proved; whether the map shows the groups before the message.
- **History.** *Operation Ivory Coast* / *Raid de Son Tay*, 21 November 1970: the raiders found the camp empty. Context: scratches copied from a cell wall.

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
