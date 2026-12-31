# Hostage rescue missions: specification

Status: proposal; `lyon-van` and `twentieth-convoy` are built. Extends [spec.md](spec.md); terms are in [GLOSSARY.md](../GLOSSARY.md), the format in [tools/missions](../tools/missions/README.md). Every number (size, guards, timings) is a starting point, to be tuned with the simulated player.

Nine missions, five in 1943 (the era, not the year: two happen in 1944 and 1945) and four in the Cold War. The people led to safety are **wards**.

| Id | Name (fr / en) | Era | Team | Wards | Engine work |
|---|---|---|---|---|---|
| lyon-van | Le fourgon de Lyon / The van in Lyon | 1943 | 3 | 1 group of 4 | looks |
| twentieth-convoy | Le vingtième convoi / The twentieth convoy | 1943 | 4 | 3 groups, 17 | looks |
| amiens-breach | La brèche d’Amiens / The breach at Amiens | 1943 | 4 | 2 groups, 9 | looks, breach |
| warsaw-arsenal | Sous l’arsenal / Under the arsenal | 1943 | 4 | 1 group of 5 | looks |
| rice-field-camp | Le camp au bout des rizières / The camp past the paddies | 1943 | 5 | 3 groups, 18 | looks |
| ambassador-guests | Les invités de l’ambassadeur / The ambassador’s guests | Cold War | 3 | 2 groups, 6 | looks, items |
| bernauer-tunnel | Le tunnel de la Bernauer Strasse / The tunnel on Bernauer Strasse | Cold War | 4 | 3 groups, 14 | looks |
| mining-town | La ville minière / The mining town | Cold War | 5 | 3 groups, 15 | looks, events in a first mission |
| empty-camp | Le camp vide / The empty camp | Cold War | 4 | 2 groups, 8 | looks, events in a first mission |

## Rules that bind every design

From the rules as they are:

- A group holds 1 to 10 wards, who follow in file, never split, neither swim nor climb, and take stairs and ladders.
- A tied group is freed by whoever takes it in charge (3 s instead of 1 s). A locked door is opened by the technician.
- A disguise does not cover the wards. Guards shoot them only when no specialist is in sight.
- Level 0 is the ground: nothing lies under it. A tunnel is a corridor of level 0.
- A charge destroys only the target of a destroy objective, and opens no wall.
- A vehicle cannot be stopped nor boarded. A vehicle that has stopped for good is furniture, its crew guards on foot.
- No camera in 1943. 25 guards at most, 80 × 60 cells at most.
- The simulated player wants every spot to stay safe while the whole file passes: groups of 6 at most here.

For every mission:

- Real events, invented mission: no real person is a ward, a guard or a specialist.
- Briefing, context and names in French and English, each written for itself. The context is a fictional document of the time.
- One optional `quiet` objective, added by the tools.
- Accepted when the simulated player wins it with every ward safe, `missions:review` is read, and it has been played by hand.

## Shared work

### Ward looks

`WARD_LOOKS` holds `ambassador`, `banker` and `captive`, and a look is also the name of the model. A group has one look for all its members. New looks, each a person model with the same joints as `captive`:

| Look | Drawing | Used by |
|---|---|---|
| `resistant` | torn jacket, shirt open, beret or bare head | lyon-van, amiens-breach, warsaw-arsenal |
| `deportee` | long coat, hat or scarf, a small bundle; civilian, no camp uniform | twentieth-convoy |
| `prisoner-of-war` | faded shorts and shirt, thin, some bandaged | rice-field-camp, empty-camp |
| `diplomat` | 1979 suit or skirt suit, coat, travel bag | ambassador-guests |
| `civilian-70s` | shirt with wide collar, dress, suitcase | bernauer-tunnel |
| `expatriate` | light short-sleeved shirt, work trousers, straw hat | mining-town |

A look may have several drawings (`VARIANTS`), which the members of a group wear in turn, as `deportee` does. A child, or looks chosen by the mission, would need a list of looks per group; left out.

### Model conventions

Written in TypeScript in `tools/props/models`, built with `npm run models`. Each piece of furniture has a row in `CATALOG` (footprint and cover), stays inside its footprint and is drawn at least as high as its cover ([catalog.test.ts](../tools/props/catalog.test.ts)). 1943 has the plain name, the Cold War `-cold-war` and a place in `DATED` when both eras need it. A new vehicle also has a row in `VEHICLES` with its seats. A new item joins `ITEMS`.

### Wall breach (amiens-breach only)

A destroy objective gains an optional `opens`, a segment of wall like a door. When its charge goes off, the target goes and the segment opens, for paths and for sight. The explosion is heard and draws guards as any charge does. A test plays it by hand, and the recorded games must replay identically.

### Order of production

1. `lyon-van`: smallest, fixes the look of a freed group. Played by hand before going on.
2. `ambassador-guests`, `warsaw-arsenal`: no engine work.
3. `twentieth-convoy`, `mining-town`, `bernauer-tunnel`: long files, the hardest to prove.
4. `rice-field-camp`, then `empty-camp` (events), then `amiens-breach` (breach).

---

## 1. The van in Lyon (`lyon-van`)

**Story.** Lyon, autumn 1943, dusk. A prison van taking resistance members back to the cells has stopped at a crossroads behind a felled tree. Free them before the relief column, and lead them to the baker’s yard.

**Map**, 46 × 32, dusk. An avenue west to east, a side street south. The van stands mid-crossroads, the felled tree ahead of it. A café and a garage give two ways round. Extraction: the baker’s yard, north-west.

**Wards.** One group, 4 `resistant`, tied, sitting behind the van.

**Guards**, 9: driver and officer at the cab, two sentries at the rear doors, two patrollers on the pavements, three in an escort car further east. One vehicle: a motorcycle going round the block. One alarm: a field telephone in the café; 3 reinforcements from the east.

**Objectives.** 0: lead the four to the yard. 1 (optional): take the transfer list (`documents`) from the cab.

**Walkthrough idea.** Infiltrator takes down the café sentry; spy takes their uniform and draws the officer away; infiltrator takes down the rear sentries and hides them; marksman shoots the far guard once the motorcycle is out of earshot; infiltrator takes the group in charge. Team: infiltrator, spy, marksman.

**What it teaches.** A tied group costs 3 s in the open: clear sight first.

**New assets**

| Model | Size | Cover | Note |
|---|---|---|---|
| `prison-van` | 2.2 × 5 | 2.2 | grey box body, barred window, rear doors open |
| `felled-tree` | 5 × 1.2 | 1.0 | blocks the avenue |
| `advert-column` | 1 × 1 | 2.4 | Lyon street column with posters |
| `gazogene-car` | 1.8 × 3.9 | 1.3 | car with its wood-gas boiler |
| `resistant` | person | | ward look |

**History.** Context: a note from the woman who watched the van’s hours from a window, counting minutes.
References: *Raymond Aubrac* (fr, en): his escape of 21 October 1943, during a transfer in Lyon, is the model; the people and the crossroads are invented. *Lucie Aubrac* (fr, en): who mounted that operation.

## 2. The twentieth convoy (`twentieth-convoy`)

**Story.** Belgium, a night of April 1943. A deportation train will pass the bend between Mechelen and Leuven. A red lamp stops it. Open the wagons and lead everyone into the wood before the escort regroups.

**Tone.** A real persecution. No swastika or camp imagery, no uniform of camp detainee, no jokes in replies, no loot line in front of the deportees. The briefing says what the train is.

**Map**, 72 × 40, night. The track west to east on a flat bed of concrete and dirt. Locomotive west, escort carriage east, three freight wagons between. North: a ditch of dirt and a row of hedges with gaps, then the wood (extraction and goal). South: fields, a road and a level-crossing hut.

**Wagons.** Each is a room of 8 × 3, wooden floor, one locked door on the north side, so that people can stand inside. Bogies, buffers and couplings are drawn at both ends.

**Wards.** Three groups of `deportee`: 6, 6 and 5, seventeen people.

**Guards**, 16: an officer and six standing around the escort carriage, four patrollers along the north side who face the train when they stop, two sentries between wagons, two at the locomotive, one at the crossing. No vehicle. One alarm: the signal telephone by the hut; 4 reinforcements from the crossing. A `searchlight` by the carriage is scenery.

**Objectives**

| # | Kind | Required |
|---|---|---|
| 0 | the first wagon to the wood | yes |
| 1 | the second wagon to the wood | yes |
| 2 | the third wagon to the wood | yes |

**Saving everyone.** Objectives 0 to 2 together are all seventeen. The walkthrough does all three, and [a test](../src/playtest/twentieth-convoy.test.ts) asserts that the recorded game ends with 17 wards safe. No event and no timer forces a choice, and the alarm can be disabled.

All three wagons are required: with the last two optional, the mission ended as won while they were still full.

**Walkthrough.** Infiltrator takes down three of the north patrollers and the marksman shoots the fourth; the technician opens each lock in turn; infiltrator leads wagon 1, spy wagon 2, technician wagon 3, so that no file waits on another. The spy distracts nobody and the alarm is left alone. Team: infiltrator, spy, marksman, technician.

**New assets**

| Model | Size | Cover | Note |
|---|---|---|---|
| `wagon-bogie` | 2.4 × 1 | 0.6 | wheels and buffers at the ends of a wagon room |
| `escort-carriage` | 6.9 × 2.4 | 2.9 | third-class carriage, lit windows |
| `red-lantern` | 0.4 × 0.4 | 0 | hurricane lamp wrapped in red paper, on the track |
| `level-crossing-hut` | 2 × 2 | 2.6 | brick hut, telephone |
| `crossing-barrier` | 4 × 0.3 | 0 | |
| `deportee` | person | | ward look |

**As built, harder version.** This replaces what is said above where they differ. The second wagon opens to the south, so its file leaves between two wagons. A motorcycle runs between the hedge and the wood. Once the first wagon is safe the officer moves into the ditch; once the second is, a guard of the carriage comes up towards the third. Both are reliefs, warned 30 s ahead, and neither forces a choice. No signal telephone and no reinforcements. The simulated player wins 4 of 4 steady games and 1 of 6 sloppy ones, and the recorded game saves all seventeen.

**History.** Context: a railwayman’s account, invented, who drove as slowly as he dared.
References: *Convoi no 20 du 19 avril 1943* (fr) / *Attack on the twentieth convoy* (en): three young people with one pistol and a lamp stopped this train; the mission follows the idea, with invented people and more wagons opened. *Youra Livchitz* (fr): who led the attack.

**Proof.** Rank 126; 3 of 4 steady games and 5 of 6 sloppy ones won. Left from the review: the guards of the locomotive, the crossing and the carriage watch no direct way, they are the escort one sees.

## 3. The breach at Amiens (`amiens-breach`)

**Story.** Amiens, February 1944, midday snow. Twelve days from now it will be too late. Blow the outer wall, open the two wings, and take the prisoners out through the gap while the garrison eats.

**Map**, 60 × 44, day, snow. A walled prison: two cell wings in a cross, guard mess to the south, gatehouse east. The weak stretch of wall is north-west, the trucks wait across the road.

**Wards.** Two groups of `resistant`: 5 in the west wing, 4 in the north wing, each behind a locked door.

**Guards**, 20: eight in the mess (officer included), two per wing, two at the gate, two on the yard, four on the outer road. One vehicle: a half-track round the outer road. Two alarms; 5 reinforcements from the gate.

**Objectives.** 0: blow the wall (destroy, `opens`). 1: west wing to the trucks. 2: north wing to the trucks. 3 (optional): take the register (`documents`) from the office.

**Walkthrough idea.** Technician opens both wings first, silently; sapper blows the wall last, when both groups can be taken; marksman holds the yard; two escorts leave at once. The mission is about order: the blast wakes everything. Team: sapper, technician, marksman, infiltrator.

**New assets**

| Model | Size | Cover | Note |
|---|---|---|---|
| `cracked-wall` | 3 × 0.6 | 2.6 | the target, old brick |
| `wall-rubble` | 3 × 1.4 | 0.6 | left where it stood, walkable |
| `cell-door` | decor on a door | | iron, spyhole |
| `prison-gate` | 4 × 0.6 | 0 | gatehouse leaves |
| `mess-table` | 2.7 × 1 | 0.8 | benches, bowls |

**History.** Context: a page torn from a warder’s order book.
References: *Opération Jéricho* (fr) / *Operation Jericho* (en): the RAF bombed this prison on 18 February 1944 to open it, and many prisoners died. The mission replaces the bombs with a charge and invents all the rest.

## 4. Under the arsenal (`warsaw-arsenal`)

**Story.** Warsaw, late March 1943, late afternoon. A van takes prisoners from the Pawiak back to interrogation and passes before the old arsenal. It has stopped there. Get them out, one of them can barely walk.

**Map**, 52 × 40, day. The long red front of the arsenal north, a wide street, a tram standing, two side lanes. Passers-by walk the pavements and hide the specialists (crowds). Extraction: a courtyard reached through a passage, south-west.

**Wards.** One group of 5 `resistant`, tied.

**Guards**, 14: four at the van, officer, four on the street, two at the tram, three at the far post. One vehicle: a jeep patrolling the street with a passenger looking back. One alarm; 4 reinforcements.

**Objectives.** 0: the five to the courtyard. 1 (optional): take the interrogation file (`documents`).

**Walkthrough idea.** Infiltrator and spy approach inside the crowd; sapper cuts the courtyard fence to shorten the way out; the jeep’s round gives the window; spy takes the group in charge. The hurt prisoner is story only: wards have one speed. Team: infiltrator, spy, sapper, marksman.

**Check early.** Whether guards recognise a ward walking in a crowd. If they do, the passage must be reached without crossing it.

**New assets**

| Model | Size | Cover | Note |
|---|---|---|---|
| `arsenal-front` | 6 × 0.8 | 3 | arcade section, repeated along the north |
| `tram-1940` | 2.3 × 8 | 2.5 | or reuse `tram` if it reads as 1943 |
| `handcart` | 1 × 2 | 0.9 | |
| `shop-sign-post` | 0.3 × 0.3 | 0 | street signs in Polish |

`prison-van` and `resistant` come from mission 1.

**History.** Context: a scout’s notebook, code names only.
References: *Opération Arsenal* (fr) / *Operation Arsenal* (en): on 26 March 1943 young members of the underground freed prisoners from such a van; the mission invents its people. *Jan Bytnar* (fr, en): the friend they came for, who died of his injuries days later.

## 5. The camp past the paddies (`rice-field-camp`)

**Story.** Luzon, January 1945, night. A camp of sick prisoners, and a garrison expecting nothing. Cross the paddies, bring everyone out, and walk them to the ox carts at the river.

**Map**, 80 × 56, night. Paddies and dikes south and west, a road with a ditch, the bamboo camp north-east: three barracks, a hospital hut, four watchtowers, wire (the sapper cuts it). River bank and carts south-west.

**Wards.** Three groups of `prisoner-of-war`: 6 (barracks A), 6 (barracks B), 6 (hospital).

**Guards**, 22: six sentries at the tower feet and gate, eight patrollers, officer, seven in the guard quarters. Two vehicles: a half-track on the road, a jeep inside. Searchlights are scenery. Two alarms; 6 reinforcements from the road.

**Objectives.** 0, 1, 2: each group to the carts, all required. 3 (optional): destroy the radio mast (`antenna`).

**Walkthrough idea.** Sapper cuts two gaps in the wire; marksman shoots two tower sentries far apart from the others; infiltrator clears the hospital side; three escorts leave by the gap along the dike, one after the other. Team: infiltrator, marksman, sapper, spy, technician.

**Risk.** The largest map and the longest walk: proving it may take minutes a game. Shrink the approach first.

**New assets**

| Model | Size | Cover | Note |
|---|---|---|---|
| `watchtower` | 2.2 × 2.2 | 2.6 | bamboo legs, thatched roof |
| `bamboo-barrack` | 4 × 3 | 2.8 | scenery around the barrack rooms |
| `ox-cart` | 1.6 × 3.4 | 1.0 | with its buffalo |
| `buffalo` | 1 × 2.2 | 1.1 | |
| `dike` | 3 × 1 | 0.6 | low bank to crawl behind |
| `prisoner-of-war` | person | | ward look |

**History.** Context: a letter written on the back of a ration label.
References: *Raid de Cabanatuan* (fr) / *Raid at Cabanatuan* (en): on 30 January 1945 Rangers, scouts and Filipino guerrillas freed hundreds of prisoners, carried off in buffalo carts; the camp here is invented and much smaller.

## 6. The ambassador’s guests (`ambassador-guests`)

**Story.** Tehran, January 1980. For weeks two Canadian households have hidden six diplomats who were not in their embassy when it was taken. The neighbourhood is being searched. Fetch the passports Ottawa has sent, bring the guests out of both houses, and get them to the cars for the airport. Nobody must fire.

**Canada at the centre.** The briefing, context, references and names tell what Canadians did: the homes of Ambassador Taylor and of John and Zena Sheardown, the embassy staff who prepared the departure, the government that issued the passports. The six are Americans and the history note on the event says so plainly; no other role is told or staged.

**Map**, 66 × 46, night. A walled residential quarter. North-west: the ambassador’s house. East: the Sheardowns’ house. South: the Canadian embassy, with its diplomatic bag room. Streets with passers-by. Goal: two embassy cars in the yard of the embassy. Canadian flag over the door.

**Wards.** Two groups of `diplomat`: 2 (ambassador’s house), 4 (Sheardown house). Free, not tied.

**Guards**, 15, militiamen and an officer: patrols in the streets, one post before each house’s street, a search party of four that goes from door to door. Two vehicles: a jeep and a pickup. One alarm: a street post; 4 reinforcements.

**Objectives**

| # | Kind | Required |
|---|---|---|
| 0 | take the Canadian passports (`passports`) from the embassy | yes |
| 1 | the ambassador’s guests to the cars | yes |
| 2 | the Sheardowns’ guests to the cars | yes |
| 3 | take the entry stamp (`stamp`) to date the visas | no |

No guard is meant to be harmed: a harder `quiet` game is the point. The team’s weapons stay available, the rules have no bloodless requirement.

**Walkthrough idea.** Technician opens the bag room; infiltrator stuns a lone militiaman; spy, in the uniform, draws the post away from each street; infiltrator brings the two groups by the back lanes. Team: spy, technician, infiltrator.

**New assets**

| Model | Size | Cover | Note |
|---|---|---|---|
| `canada-flag` | 0.4 × 0.4 | 0 | maple leaf |
| `embassy-car-cold-war` | 1.8 × 3.9 | 1.3 | black saloon with a small flag; or `black-car` with the flag |
| `diplomatic-bag` | 1 × 0.5 | 0.4 | sealed canvas sack |
| `passports` | item | | dark blue booklets |
| `stamp` | item | | hand stamp and pad |
| `courtyard-pool` | 3 × 2 | 0 | blue tiled basin |
| `scrabble-table` | 1.8 × 1.8 | 0.7 | what the guests did all those weeks |
| `diplomat` | person | | ward look |

**History.** Context: the diary of an invented secretary of the Canadian embassy: the shopping bought for two so as not to draw eyes, then for eight; the dates checked on each visa; the closing of the embassy.
References: *Subterfuge canadien* (fr) / *Canadian Caper* (en): Canada sheltered them for 79 days and gave them true Canadian passports by a secret order of its government. *John Sheardown* (en): he and Zena Sheardown opened their home; an immigration officer of the Canadian embassy.

## 7. The tunnel on Bernauer Strasse (`bernauer-tunnel`)

**Story.** Berlin, October 1964, night. Students have dug from a bakery in the West to an outhouse in the East. Families are waiting in the flats, the border guards pass every few minutes. Bring them to the outhouse and through.

**Map**, 72 × 40, night. East: tenements and a backyard with the outhouse. Middle: the death strip and the Wall. West: the bakery. The tunnel is a corridor two cells wide, closed by walls, under a ceiling, from outhouse to bakery: nothing above sees in. The goal is the bakery.

**Wards.** Three groups of `civilian-70s`: 4, 5, 5, in three flats.

**Guards**, 18: border patrols on the strip, two pairs in the streets, a post at the corner, a plain-clothes officer near the courtyard. One vehicle: a jeep along the Wall. Two cameras on the Wall. Two alarms; 5 reinforcements.

**Objectives.** 0, 1, 2: each family through to the bakery, all required. 3 (optional): take the courier’s list (`codebook`) before the police do.

**Walkthrough idea.** Spy distracts at the corner; infiltrator takes the officer before a family reaches the courtyard; technician blinds the camera that sees the outhouse; the families cross one at a time, the others waiting indoors. Team: spy, infiltrator, technician, marksman.

**New assets**

| Model | Size | Cover | Note |
|---|---|---|---|
| `berlin-wall` | 4 × 0.6 | 2.8 | concrete slabs with a tube on top |
| `bakery-oven` | 2.4 × 1.6 | 1.6 | |
| `outhouse` | 2 × 2 | 2.4 | hides the tunnel mouth |
| `tunnel-props` | 2 × 0.3 | 0 | wooden frame and bulb |
| `border-watchtower-cold-war` | 2.4 × 2.4 | 2.8 | or `watchtower` of mission 5 in concrete |
| `civilian-70s` | person | | ward look |

**History.** Context: a slip of paper with a password and a house number.
References: *Tunnel 57* (fr, en): 57 people left the East by such a tunnel on 3 and 4 October 1964; a border guard was killed, by another’s fire, and the East accused the helpers for decades. *Mur de Berlin* (fr) / *Berlin Wall* (en).

## 8. The mining town (`mining-town`)

**Story.** Shaba, Zaire, May 1978, late afternoon. Rebels hold a copper town; paratroopers land tomorrow. Tonight, three houses of foreigners will not wait. Gather them at the school.

**Map**, 80 × 60, dusk. Three quarters on a slope round the pit: villas east, a mission hospital south, the company offices north. Red dirt roads, jacaranda and mango trees. Goal and extraction: the school, west.

**Wards.** Three groups of `expatriate`: 6 (villa, free), 5 (hospital, free), 4 (offices, tied).

**Guards**, 22, rebels in mixed dress: three posts, patrols of two, an officer with followers. Three vehicles: two pickups on the roads, a jeep at the roundabout. No camera. Three alarms; 6 reinforcements from the north road.

**Objectives.** 0, 1, 2: each house to the school, all required. 3 (optional): destroy the rebels’ fuel (`fuel-drums`).

**Events.** At 6 minutes: a radio message, then reinforcements search around the villas. Never a loss by itself. Dropped if the proof cannot hold.

**Walkthrough idea.** Planning: sapper’s charge at the fuel dump draws patrols north while the hospital leaves; spy and infiltrator fetch the villas; technician opens the offices last. Team: sapper, spy, infiltrator, marksman, technician.

**Tone.** More African than European civilians died there: the context says so, and townspeople walk the streets as passers-by.

**New assets**

| Model | Size | Cover | Note |
|---|---|---|---|
| `colonial-villa-porch` | 4 × 1.2 | 2.6 | veranda along the villa rooms |
| `mango-tree` | 1.2 × 1.2 | 2.8 | |
| `jacaranda` | 0.4 × 0.4 | 0 | violet crown |
| `ore-wagon-cold-war` | 2.2 × 6.9 | 2.0 | loaded with green ore |
| `headframe` | 3 × 3 | 0 | mine winding tower |
| `school-board` | reuse `board` | | |
| `expatriate` | person | | ward look |

**History.** Context: the last page of a nurse’s duty log.
References: *Bataille de Kolwezi* (fr) / *Battle of Kolwezi* (en): French and Belgian paratroopers retook the town in May 1978; hundreds of civilians had been killed. The night rescue here is invented.

## 9. The empty camp (`empty-camp`)

**Story.** North Vietnam, November 1970, night. A helicopter has set you down by a prison camp where aircrew are held. The cells are open and cold. Somebody moved them, and not far.

**Map**, 76 × 56, night. West: the compound, walls, two cell blocks, a guard hut. A river with a footbridge and a ford. East: a farm with a cellar and a barn. Extraction first at the landing field by the compound, then moved east.

**Flow**

1. The briefing tells of the compound only. Objective 0: reach the cell block.
2. Event, trigger: a specialist in the block. Radio, 30 s: the prisoners were moved to the farm across the river. Effects: objectives 1 and 2 appear, the extraction moves to a field east.
3. Optional before leaving: take the camp’s log (`documents`).

**Wards.** Two hidden escort objectives over two groups of 4 `prisoner-of-war`, tied, at the farm from the start. Guards do not care about them until they are taken.

**Guards**, 19: five in the compound (few, it is empty), four on the road and bridge, ten at the farm. One vehicle: a jeep on the road. One alarm per site; 4 reinforcements.

**Walkthrough idea.** Infiltrator reaches the block; marksman covers the bridge; diver takes the sentry at the ford; technician opens the cellar; two escorts bring the groups to the field. Team: infiltrator, marksman, diver, technician.

**Engine.** Events exist and are only used by variants: check that a first mission with events builds, saves, reloads and is proved, and that the map does not show the two groups before the message, or accept that it does.

**New assets**

| Model | Size | Cover | Note |
|---|---|---|---|
| `tiger-cell` | 2 × 1.5 | 1.6 | empty bamboo cage |
| `footbridge-rail` | 4 × 0.3 | 0.6 | |
| `rice-barn` | 3.8 × 3.2 | 2.9 | or reuse `stilt-house` |
| `cellar-hatch` | 1.2 × 1.2 | 0 | |
| `helicopter-cold-war` | exists | | the one that set you down |

`prisoner-of-war`, `watchtower` and `buffalo` come from mission 5.

**History.** Context: scratches copied from a cell wall: a calendar, initials, a last line about a lorry.
References: *Raid de Son Tay* (fr) / *Operation Ivory Coast* (en): on 21 November 1970 a raid on such a camp found it empty; the prisoners had been moved before the raiders came. Here they are still within reach, which is invented.

---

## Open

- The breach is the largest engine work: without it, mission 3 becomes a wire fence cut by the sapper.
- Events in a first mission, not a variant (missions 8 and 9), have not been tried.
- Whether wards are hidden by crowds (missions 4, 6 and 8).
- A look with a single drawing makes files of clones; more drawings would cure it.
