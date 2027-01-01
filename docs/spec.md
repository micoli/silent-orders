# United Freedom Shadows: specification

Real-time infiltration in the browser, in the spirit of the Commandos series, with an original name, characters and missions. One to six players lead a team of specialists. No game server: the host's browser runs the game. Terms are in [GLOSSARY.md](../GLOSSARY.md), structural decisions in [adr](adr).

## Principles

- Hand-made missions of 15 to 25 minutes, solved by observation and timing.
- The same mission is played alone or together ([ADR 0003](adr/0003-players-share-the-specialists.md)).
- An era changes the equipment and adds a few threats. The Cold War came first, then 1943 and the 2020s, with the same rules; [2350](#the-era-of-2350) has rules of its own.
- Playable on computers, tablets and phones from the first version ([ADR 0005](adr/0005-phones-from-the-first-version.md)).

## First version

Two hundred missions and two training grounds, over four eras, with the six specialists, up to three levels, one to three players. It was first planned with the Cold War pilot mission alone.

Out of scope: boats, driving by the team, dogs, sweeping searchlights, microphones, progression, sharing missions between players.

## The era of 2350

The first three eras share their rules. 2350, the latest, keeps them but for what follows; the [plan of the era](era-2350.md) has the values and the reasons, and [the rules of the code](../src/shared/world/rules.ts) the ones in force.

- A guard belongs to one of two factions, the Earth Alliance or the Tharsis Republic. The team belongs to neither.
- A mission may be airless: everything outside its rooms is in the vacuum. Rooms linked by doors, ladders or stairs make one compartment.
- No noise carries in the vacuum, and a noise made with air stays in its compartment ([ADR 0016](adr/0016-no-noise-carries-in-a-vacuum.md)).
- Each specialist has an air supply of their own, spent in the vacuum, faster when running, half as fast for the diver. Without any, they lose health. An air station fills it, and whoever revives a teammate shares theirs with them.
- An airlock is a link that takes time and lets one person through at a time. The technician locks it.
- Guards whose patrol goes out, and the reinforcements of an airless mission, wear a suit. A guard in a suit who raises the alert warns those around by radio.
- A charge on a hull panel empties a compartment for good, and kills whoever has no suit there.
- Open space, beyond a hull, is for the diver alone, who can cut their thrusters to drift unnoticed for a while.
- One ability of five specialists is replaced, on the same button and key ([ADR 0015](adr/0015-an-era-may-replace-an-ability.md)).

| Who | In 2350 |
|---|---|
| Marksman | `railgun` for the rifle: through inner walls, never a hull, on a target a specialist sees at that moment; 2 slugs |
| Sapper | `pulse` for the grenade: blinds cameras and drones around where it lands, for a while |
| Spy | `hologram` for the stone: a guard who sees it goes to look |
| Technician | `hack` for `disable`: in sight, from a few cells; a hacked camera shows what it sees, and an airlock can be locked and unlocked |
| Diver | Open space instead of water; drowning is called dragging out |
| Infiltrator | Cuts the radio instead of gagging; the rule is the same |

## Specialists

The abilities of the first three eras.

| Who | Abilities |
|---|---|
| Everyone | Walk, run (noisy), crawl, pick up, loot a tied or dead guard (2 s), heal, revive, fire a pistol (noisy, weak) |
| Infiltrator | Knife (silent, lethal, even on a guard in alert), stun (90 s), tie up a stunned guard (3 s), gag a tied one (2 s), carry and hide a body, climb marked walls |
| Spy | Take the uniform of a body, hold a guard's attention by talking, make a guard look elsewhere |
| Sapper | Cut a fence, set a trap that silently takes down the guard who steps on it, set a timed charge, throw a grenade |
| Marksman | Shoot one guard dead from up to 24 cells, in sight and without moving, with 4 cartridges; discovers guards from 28 cells |
| Technician | Disable an alarm, a camera or the lock of a door, in 3 s and without a noise |
| Diver | Swim, dive for 15 s without being seen, drown a guard on the bank without leaving a body |

The last three are detailed in [specialists.md](specialists.md).

A specialist out of health is down for 60 s, during which a teammate can revive them. Past that they die and the mission fails.

### Disguise

A uniform opens the restricted zones of its rank. The spy is exposed by an officer at short range, whose growing doubt shows above their head, or by any guard who sees them carry a body, hold a weapon or enter a zone the uniform does not allow. Once exposed, the spy loses the uniform and must find another.

## Guards

Three kinds: sentry, patroller, officer. In 2350 they are drawn by faction, with a suit or without.

| State | Entered when | Behaviour |
|---|---|---|
| Calm | Start, or a search that finds nothing | Holds the post or follows the patrol |
| Suspicion | Noise, steps right beside them, partial detection | Goes to look |
| Alert | Full detection, body found | Fights, or runs to an alarm |
| Search | Target lost | Looks around the last known position |

A guard who reaches an alarm calls reinforcements. The near zone of a vision cone notices anyone; the far zone only a standing specialist. Vision cones are shown by default and can be hidden with a button; a long press on a guard shows only that guard's. A guard hears someone walking within two cells wherever they look, unless a wall stands between them, the walker crawls, or a uniform makes them one of their own. Within one cell, drawn as a yellow circle, walking is noticed as if in the near zone; within 0.6, drawn in red, anyone is, even crawling. Someone crawling stands up by themself at the last moment when an order takes it (knife, stun, carry, talk, or a shot or a throw over cover), and lies down again after it. While the selected specialist crawls, a cone shows only what still threatens them: the near zone, cut by low cover.

A tied guard still wakes up 90 s after the blow, but sees nothing and cannot move: they cry out at once, then every 8 s, even on a shoulder. The cry is a noise like any other, which tells where they are and not where the team is. They can be stunned again, killed, carried or stripped of their uniform. A guard who sees them is alerted as by a body, then frees them in 3 s once beside them, and both search around. The cry alone does not count as an alert. The button to tie up shows only when a stunned guard in sight can be tied.

A tied guard can also be gagged, stunned or already awake, but not on a shoulder. Gagged, they make no noise at all. They still alert whoever sees them, who then takes off the ropes and the gag together, in the same 3 s.

### Loot

A tied or dead guard can be looted once, by one specialist for the whole team; their uniform is apart. It takes 2 s without a noise, lying down or not, and gives a spy in uniform away while it lasts. What is found depends on who loots:

| Who | Finds |
|---|---|
| Marksman | 1 cartridge |
| Sapper | 1 grenade |
| Infiltrator | 1 medkit |
| Spy, technician, diver | 4 bullets |

A supply the mission sets to 0 is never found: 4 bullets take its place, or nothing if those are at 0 too. There is no upper limit. In a plan, the steps after a loot count on what it will give.

The extraction is sealed while a guard is in alert or search. A tied guard never seals it.

A specialist who waits for their first order kneels and is noticed by nobody, so that the map and its patrols can be studied for as long as needed. The clock of the debrief starts with the first order.

## Wards

People to bring somewhere: an ambassador, a banker, hostages ([ADR 0017](adr/0017-a-ward-follows-an-escort.md), [ADR 0018](adr/0018-wards-move-as-one-group.md)). A mission lists them in groups of 1 to 10, each with a name, a look, a voice and whether it starts tied. A group may also start behind a lock, which the technician opens as any other.

- A specialist takes a group in charge by tapping one of its members, after untying it if need be (1 s, or 3 s to untie). "Wait here" (`,`) leaves it where it is. Both can be steps of a plan.
- The group follows its escort in file, never splits, takes on the posture of walking, running or crawling, and uses stairs and ladders. It does not swim and does nothing else: where it cannot follow, it waits. The escort keeps every ability.
- Guards recognise wards once they are taken in charge, as they do specialists, and shoot them only when no specialist is in sight. Passers-by hide them too ([crowds.md](crowds.md)).
- The `escort` objective names a group, a zone and how many must reach it (all by default). A ward is safe once in the zone. A dead ward stays dead: the mission is lost only when a required escort objective can no longer be met.
- A group speaks with one voice: taken in charge, told to wait, seen, hurt, safe.
- Wards cannot wear a uniform, and there is none where the air runs out.

## Vehicles, cameras and drones

| | Eras | Watches | Once someone is recognised |
|---|---|---|---|
| Vehicle | 1943, Cold War, 2020s, each model in its own | A driver, who looks ahead in a narrow cone, and up to four passengers, who each look their own way | It stops, and its crew get out and act as guards on foot. Once calm, they get back in and drive on |
| Camera | Cold War, 2020s, 2350 | From high up, turning from side to side, only in its cone | Follows them as far as it turns, rings the alarm and sends the guards within 20 cells |
| Drone | 2020s, 2350 | From above walls and fences, wide but not far; a roof hides from it | The same, and flies after them |

A machine rings the alarm by itself, without an alarm box. It hears nothing, feels nobody beside it, and takes a uniform for what it shows, except where the uniform is not allowed. It never seals the extraction. A shot, a grenade or a charge breaks it, which counts as nobody killed. Nobody in a vehicle can be knifed, stunned or talked to, but they can be shot. A vehicle stops for good without its driver, and waits rather than run anyone over. The team remembers where it saw a camera.

## Starting values

Kept in a single rules file and tuned by playing.

| Value | Setting |
|---|---|
| Vision cone | 6 cells near, 12 far, 70° |
| Vision cone of a driver / camera / drone | 6, 13, 45° / 5, 10, 50° / 5, 9, 100° |
| Speed of a drone, calm / alert | 2 / 3 cells a second |
| Full detection | 0.5 s near, 2 s far |
| Search | 30 s |
| Noise, walk / run / cry of a tied guard / rifle of the marksman / pistol | 2 (nothing in between) / 5 / 10 / 10 / 15 cells |
| Noise, railgun / pulse, in 2350 | 15 / 5 cells |
| Officer exposing the spy | 4 cells, 2 s |

## Extra specialist

Before a mission, the players may take along one specialist it does not call for, and only one. They start beside the team, with the usual supplies, and must be extracted like everyone else. Missions, medals and recorded games are designed for the team alone. Alone, the choice is made in the file of the mission and remembered on the device, and each team has a tree of saves of its own; together, the host chooses in the lobby. The demonstration always shows the team of the mission.

## Selecting several specialists

- Several of a player's specialists can be selected and given one order: Shift and a click on a portrait or a specialist, Shift and their number, a long press on a portrait, or 0 for all. There is no selection rectangle, since dragging moves the view.
- Only specialists on their feet and controlled by the player can be in a selection of several. One who goes down leaves it.
- The first one selected leads: the view, what is shown as seen, the cones and the level follow them, and only they reply.
- A group walks, runs and crawls. Abilities and dropping a body need a single specialist.
- Sent to a point, each goes to a free place beside it, on the same side of any wall, at their own pace. One message says if any cannot go.
- Crawling lays everyone down if anyone stands, and raises them otherwise. In a plan, each gets a step which switches.
- While preparing a plan, each selected specialist gets a walk step, without a rendezvous; those who already have five are left out.
- A tap on one specialist or their portrait, their number, Escape or choosing a step of the plan goes back to one.

## Plans

- A plan holds up to five steps ahead for each specialist. All start their first step at the same moment, then each goes on at their own pace.
- At a rendezvous, all the specialists of the plan wait for each other. Set after a step, it holds back everyone who has done as many steps as that one.
- A step is refused while preparing only when it can never work out: a place nobody can stand on, an ability or supplies they lack. The rest is checked when the step starts. A step that lost what it relied on is shown in red.
- Talking counts as done as soon as the guard listens; the spy goes on talking until their next step.
- The first step to fail stops the whole plan ([ADR 0014](adr/0014-a-failed-step-stops-the-whole-plan.md)). What is under way comes to its end, and the steps left can be changed and launched again. An alert stops nothing by itself.
- A plan carried out to its end stays until a player keeps it, to change it or launch it again from its first step, or deletes it. Changing it is keeping it.
- Starting a mission over asks whether to keep the plan, if there is one. It is kept whole, with the steps already carried out, and ready to be launched from the first. Together, the host decides for everyone.
- An order given to a specialist while the plan is under way takes them out of it, and nobody waits for them any more.
- Alone, time stops while the plan is being prepared. Together it goes on.
- A panel shows one row per specialist, one cell per step and one bar per rendezvous. The map shows a numbered mark for each step and the way there. Choosing a step, in either, lets its player give it another target or remove it, and the next step goes after it. On a phone, only the row of the selected specialist shows until the others are asked for.

## Playing together

- The team shares everything it sees. The map is known from the start; guards are discovered within 16 cells, then stay in sight at any distance while nothing hides them; guards out of sight are still followed for 20 s, then show only their last known position, a plain blue figure which fades away in 4 s; bodies stay.
- A specialist can be handed over during the mission, and taken over when its player disconnects.
- Each player prepares the steps of their own specialists. Everyone sees the whole plan, and anyone may add or remove a rendezvous, launch the plan and stop it.
- Time never stops or slows when several players are in the mission. Alone, the game can be paused, and slows to 30% while aiming.
- Saving is free. Any player can save and rename a save; only the host deletes one. Loading needs a majority of the players, so both when they are two: a player proposes a save, which is their vote, and a new proposal replaces the one before.

## Saves

- The saves of a mission form a tree ([ADR 0011](adr/0011-saves-form-a-bounded-tree.md)): the parent of a save is the one the mission was being played from. The screen indents only where the tree forks, and branches can be folded.
- A named save is made at once, without a question, and called after the time played and the last objective reached. It can be renamed later; renaming an automatic save makes it a named one.
- An automatic save is added when an objective is reached and after 60 s of play since the last save, but never while a guard is in alert or a specialist is down: it waits for things to settle. One is also added when leaving and before loading another save, whatever the situation, unless nothing was played since the last save or the mission is over.
- A tree keeps 50 named and 10 automatic saves. The oldest automatic one makes room; past 50 named ones, saving is refused with a short message.
- Deleting a save keeps those that came after it, which move up to its parent.
- Restarting starts a new branch. It is offered first in the list of saves, in a shared game to the host only. A mission goes on from its last save, unless it was won or restarted.
- From the title, medals, saves, extra specialists and personal settings can be exported to a file and imported on another device. Importing asks first, then replaces the settings and the saves of the same missions, adds the medals and keeps the rest; it changes nothing when they do not all fit. Saves of another version of the format are left out, and so is the token that proves who a player is in a shared game.
- The tree of a shared game is apart from the host's own. It follows the game to the next host and is gone once back in the lobby.

## Controls

| Action | Touch |
|---|---|
| Walk / run | Tap / double tap the ground |
| Select a specialist | Tap them or their portrait |
| Add to the selection | Long press on a portrait |
| Use an ability | Tap it, then its target; the range is previewed, and noisy or lethal actions ask to confirm in a ring drawn around the target |
| Move the view | Drag with one finger |
| Zoom, rotate by quarter turns | Two fingers |
| Show only one vision cone | Long press on a guard |
| Show or hide all cones | Button |
| Take a ladder or stairs | Tap its end |
| View another level | Buttons; the view follows the selected specialist when they change level |
| Show what the selected specialist sees | Button |

The mouse does the same, with keyboard shortcuts on top. Touch targets are at least 44 px and snap to the closest valid target. Phones work in both orientations, landscape recommended, down to 375 × 667; in portrait, portraits and abilities sit at the bottom.

## Rendering

Low-poly 3D from an isometric camera. In development or on localhost only, a button (or `F2`) switches to a third person view behind the selected specialist: walls stand whole, the camera comes closer rather than cross one, dragging turns it and zooming moves it back. 2350 adds grounds of regolith and deck and stars around an orbital map; there, a breached compartment turns darker and colder, and the ring of a noise nobody hears is dashed. Levels above the one in view turn transparent, and the walls of the level in view are cut low. Furniture, vehicles and people are models generated by a script ([ADR 0007](adr/0007-models-generated-by-a-script.md)). People have twelve joints and a weapon; their poses are computed from what they are doing, their steps from the distance they walk. A mission chooses its ground, its surfaces and its light: day, dusk or night.

## Sound

- Sounds never change what a guard perceives, and nothing depends on them: many play a phone without sound ([ADR 0012](adr/0012-sounds-are-told-from-the-state.md)).
- They are placed in space around the centre of the view, turn with the camera and grow when zooming in. At most 16 play at once, the closest first. The alarm is heard everywhere: loud for 5 s, then faint until it stops.
- A guard out of sight is heard within 8 cells of a specialist. Guards speak one invented language, whose tone tells their state. They speak seldom and one at a time: small talk, when they are chatty, every 30 to 70 s, at least 6 s between two guards except for a cry, and 25 s before one repeats the same kind of thing.
- Specialists reply in English, each with a voice of their own, at most every 20 s, or every 4 s when they are chatty; refusals, wounds and falls are always said. They whisper when crawling, or with a guard within 8 cells. With several players, each only hears the replies to their own orders, but everyone hears a wound or a fall.
- The ambience comes from what a mission already says: birds by day and an owl at dusk or night where there are trees, cattle on the grass of 1943 except at night, cars on concrete or in the 2020s, wind on snow or sand. A mission of 2350 has none of it, has effects of its own, and muffles what comes from the vacuum or from beyond a hull, for the players only.
- Sound starts with the first touch, stops during a pause or when the game is hidden, and is set in the pause menu, folded except for the mute button: volume of the effects, the voices and the ambience, and how much the guards and the team talk. Silent says nothing, quiet (the default) keeps what tells the player something, a guard who wonders or cries out and a pressing or occasional reply, and chatty says everything. The device remembers it.
- The files are made by `npm run sounds` ([tools/sounds](../tools/sounds)), in a container, and committed in `public/sounds`. The lines and their tunes are in `src/sound/lines.json`. Wind and siren are made while playing, since compressed files leave a gap when repeated. `/sounds.html`, served in development only, plays every file to keep or reject it.

## Demonstration

Two training grounds can be watched before they are played: **Show me** plays a perfect game, from the mission's file or from its briefing. The training yard teaches the basics, and is proposed to newcomers; the practice quarry, first of the 2350 tab, teaches air, airlocks and the new abilities. Both come before the ranked missions and have no number. Time stops before each order, which is shown as the player would give it (specialist, action button, target) with the reason for it. The viewer can pause, go to the next order or take over at any time, and nothing they saved is touched. The orders and their reasons are in `src/game/lessons`.

## Introduction

The file of a mission encloses its context: a letter, an intercept or a testimony of two to four paragraphs, for the mood only. Nothing the players need is only there.

A mission that has not been started opens with a short film, made from its file: the whole map while the briefing is typed, up to three objectives that have a place (the required ones first), the extraction zone, then the team. The recording of the briefing, if there is one, is heard over it, whatever the shot, until it ends or the film does. A tap, `Enter`, `Space` or the right arrow goes to the next shot; `Escape` or the button skips it all. It is not shown again when restarting, after the demonstration, or while trying a mission from the editor. With several players everyone has their own, which is safe since nobody notices a specialist who is waiting. The camera cuts instead of moving for those who asked their device for less motion.

## Look of the interface

The menus belong to the fiction: a title over a guarded camp at night, missions laid out as aerial photographs, orders and reports typed on paper and stamped. During a mission only pictures of the specialists, round action buttons and short lines are drawn, over the map itself; a pause leaves the map in sight and free to be moved, and a tap on it resumes. Icons are strokes of our own, never emoji. The photographs are drawn from the mission files, the faces from the models.

A picture named `splash` (jpg, png, webp or avif) in `src/assets` takes the place of the scene behind the title.

## Missions

Format: [ADR 0004](adr/0004-a-mission-format-of-its-own.md). Objectives combine four bricks: take an item, destroy a target, reach a zone, extract the team, plus escorting wards to a zone. Secondary objectives are optional.

Every mission is proved winnable by one person before it is accepted: a simulated player gives one order at a time, at most 30 a minute, without pausing, with the delay and the imprecision of a hand. The orders of a won game are kept and replayed by the tests, which also check that rushing without a look at the guards does not win unnoticed. See [ADR 0010](adr/0010-missions-are-proved-by-a-simulated-player.md). In an airless mission, its game counts as won only if nobody ever had less than 25 % of their air.

The debrief shows time, alarms, guards taken down and named saves, with three medals: fast, ghost, no death. Nothing is unlocked.

### The two hundred missions

They are ranked by growing difficulty over all eras, and listed and numbered era by era. How forgiving each one was to the simulated player is in [the playtest report](playtest.md).

- **1943**: Europe, then Africa from Dakar to the Mareth line, and Asia from Burma to New Guinea.
- **Cold War**: Europe, then Cuba and South America, Africa and Asia.
- **2020s**: cities (a bank, a museum, a metro station, a hospital) and industry (a steelworks, a gigafactory, a scrapyard, a shipyard).
- **2350**: five short missions so far, under a dome, in an ice mine, in a transit station, at the foot of a space elevator and on a wreck, each teaching one thing. An orbital yard, the pilot, is still a draft hidden from the players.

Five missions of each of the first three eras are long: six to nine objectives on the largest maps, about four times the time of the short ones. Twenty more of each of them are of medium length: four to six objectives counting the optional ones, four of the twenty with all six specialists.

### Pilot mission: listening post, Harz, 1974

Steal the tapes, sabotage the antenna, extract. A fenced yard, a two-level building and a watchtower. Secondary objective: no alarm.

## Editor

Inspired by Heist City's and kept as a computer tool, served in development only at `/editor.html`. It reads and writes the mission files of the repository, and accepts writes only from its own page on the same computer. In order:

1. Levels, ladders and stairs, outdoor ground, fences.
2. Guards and patrols: waypoints, stops, facing.
3. Patrol simulation with a timeline and a heat map of the watched areas.
4. Play from here, on the computer or on a phone through a QR code on the local network.
5. Objectives, zones, redo, multiple selection, copy and paste.

The mission check guarantees that every objective can be reached with the team's abilities, every patrol can be walked and the extraction is accessible. It does not prove that a mission can be done unseen.

## Technique

- TypeScript, React, Three.js, Vite, Vitest, Biome; `@micoli/p2p-game` for the network. Published on GitHub Pages, in French and English, under the MIT licence.
- The game can be installed as an app, and starts without a network to play alone.
- Rules are pure TypeScript, tested without a browser. No rule in the interface or the rendering.
- The host holds the only authoritative world, simulated at 20 Hz, which can be saved and restored for host migration.
- `@micoli/p2p-game` keeps the whole hosted game on the device of the host, who finds it again by opening the same address within a day. The save tree of the players is part of that game.
- Sight is exact in three dimensions and paths stay on a grid ([ADR 0006](adr/0006-exact-sight-and-paths-on-a-grid.md)). Paths use A* across levels, replacing the full grid search of Heist City.
- A phone can host. A computer is preferred as successor, and the screen stays on during a mission. Alone, leaving the app pauses and saves.
- Target: 30 frames per second on a four-year-old mid-range phone, 60 on a computer, with 25 guards on a map of 80 × 60 cells.

## Steps

Each step is playable and checked on a phone.

1. Throwaway prototype: one specialist, two guards, a flat map, touch and mouse.
2. Base: mission format, levels, paths, sight.
3. Guards: patrols, states, noise, bodies, alarms.
4. Editor, points 1 to 4.
5. The three specialists, plans, saves.
6. Playing together: sharing specialists, host migration.
7. Pilot mission with editor point 5, debrief, medals.
8. Missions of growing difficulty, each proved winnable alone: twenty at first, two hundred now.

Step 1 is done: the prototype, kept on the branch `prototype/stealth-touch`, was approved on 2026-12-25, which settles the controls above. Two of its answers changed this document: cones shown for all guards, and the sealed extraction.

Step 2 is built: mission format and check, levels, paths, sight, and a two-level training yard played with three specialists, without guards or abilities.

Step 8 is built: the missions, each won alone by the simulated player without raising an alarm; see [the report](playtest.md). It wins them in 1 to 10 minutes, short of the 15 to 25 minutes aimed at, but it knows the patrols beforehand and never hesitates; the time a person takes is still to be measured.

Step 7 is built: the pilot mission, the debrief with its three medals, which the device remembers, and the editor's point 5 with objectives, restricted zones, walls to climb and supplies.

Step 6 is built: hosting and joining with a five-letter code, a link or a QR code; the lobby where players choose their specialists; handing over, taking over from someone who is away, plans launched by anyone, loading by majority, and host migration that prefers a computer to a phone. The next host starts from a copy at most two seconds old. Tested on an in-memory network and between two tabs of a browser, including a host closed without warning, not yet between real devices.

Step 5 is built: the abilities of the three specialists, disguise, plans, objectives, quick save on the device and automatic save when leaving. Values settled on the way: a pistol shot does 50 damage out of a guard's 100, within 8 cells; a medkit gives 50 health; a stone is thrown within 10 cells and makes guards within 6 look for 4 s; a guard listens to the spy for 20 s, then not again for 30 s; a trap or a cut takes 2 and 3 s; a grenade reaches 8 cells and hurts within 2.5; a charge goes off after 20 s and hurts within 3. A charge on a weak wall opens it to people and to sight for the rest of the mission. Talking needs a uniform and does not work on officers. Supplies are 8 bullets, 1 medkit, 2 traps and 2 grenades each, unless the mission says otherwise.

Step 4 is built: the editor's points 1 to 4, and already redo, multiple selection, copy and paste from point 5. The simulation covers the first 90 seconds of calm patrols.

Step 3 is built on the same yard, now guarded: patrols alone or in a group, the four states, noise, bodies, alarms and reinforcements, health, and the infiltrator's knife, stun and carrying, brought forward from step 5 because bodies need them. Officers patrol like any guard until the spy has a disguise to see through. Measured with 25 guards on 80 × 60 cells: a frame with all cones takes 2 ms, 5 ms at the 95th percentile, on a recent computer, and the cones stay readable at the widest zoom of a phone. A real phone is still to be measured.
