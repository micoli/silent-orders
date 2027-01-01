# Evolved missions: specification

Status: events, variant format, removal proof and the four pilot variants are built; none passes the whole proof yet. Extends [spec.md](spec.md); terms are in [GLOSSARY.md](../GLOSSARY.md). Numbers are starting points, to be tuned by playing.

## Why

- Nothing happens during a mission that the briefing did not tell.
- Of 181 definitions, 79 have a walkthrough where a single specialist acts (taking an objective included), 53 of them the infiltrator alone, and 32 more the infiltrator and the sapper only.

An **evolved** version of an existing mission adds events during the game and makes the specialists depend on each other.

## The variant

- A mission keeps its original, unchanged. Its evolved version is chosen on the mission's card, is open from the start, and is not another entry of the list. No rank changes.
- It is a small file which names the original and lists only the differences: team, guards, devices, objectives, events, par, briefing. A fix of the original map reaches both.
- It is compiled into a mission of its own id (`amsterdam-registry-evolved`), so that medals, saves and the extra specialist, all kept by mission id, stay apart from those of the original.
- Its team may differ from the original's, with 3 or 4 specialists.

## Events

An event has one trigger, a warning and one or more effects.

| Trigger | Fires when |
|---|---|
| Objective | a given objective is done |
| Zone | a specialist enters a given area |
| Time | a given time has passed since the first order of the team |
| Laid | a charge on a detonator is in place |

| Effect | Does |
|---|---|
| Reinforcements | guards come in and search |
| Relief | some guards take another patrol |
| Objective | a hidden objective appears |
| Extraction | the exit zone moves |
| Rearm | a disabled alarm or lock works again |
| Convoy | a vehicle comes in |

- No trigger on alert: it would punish the players twice.
- Events are not told in the briefing. A radio message, in text, warns 30 s before the effect (set for each event), with a countdown on screen. Plans under way are not interrupted.
- An event fires once. While one that brings an objective or moves the extraction is announced, the mission cannot be won.
- Two per variant: one halfway, which changes the plan, and one at the last objective, which makes the way out harder.
- A deadline that is missed loses an optional objective or calls reinforcements. The one exception is the `deadline` effect, which loses the mission: Before dawn, where a comrade is shot at six.

## Objectives

- The objective brought by the first event is required. Later ones are as the author chooses.
- A hidden objective is in the list of the mission from the start, so that the state keeps its shape.

## Cooperation

- Each specialist of a variant has an ability the mission cannot be won without.
- At least two crossed dependencies: one specialist opens what another needs. For example the technician disables a camera that covers the infiltrator's way, or the diver drowns the sentry of the quay where the sapper lands.
- Acting at the same moment is not required. It is used where the map calls for it.

## Proof

A variant ships only when all of this holds:

1. The simulated player wins it ([ADR 0010](adr/0010-missions-are-proved-by-a-simulated-player.md)), and every event has fired in the won game.
2. It does not foresee events: it learns of them when they take effect and plans again.
3. Removal proof: for each specialist, the steps using their ability are taken out of the walkthrough, and the simulated player must then lose. Their `take` steps stay.
4. At least 3 of the 6 sloppy games are won, and a game lasts about 1.5 times as long as the original.

Limits of the removal proof: the simulated player only uses the abilities written in the walkthrough and does not search every way. A loss shows that the written way needs the ability, not that no other way exists. A variant should therefore rest its dependencies on what the map enforces (a locked door, water, a fence) where it can. A game that must be lost searches until it runs out of time, so this proof is the slowest part.

## Pilot

| Order | Mission | Era | Team today |
|---|---|---|---|
| 1 | amsterdam-registry | 1943 | infiltrator, spy, sapper, technician |
| 2 | vienna-wheel | Cold War | to be read |
| 2 | night-zoo | 2020s | to be read |
| 2 | last-connection | 2350 | two specialists: one or two to add |

1. Events, the variant format, the removal proof and the Amsterdam variant. Played by hand before going on.
2. The three other variants.
3. More are made only if, after playing them, at least 3 of the 4 variants are preferred to their original for a replay.

| Variant | Steady | Sloppy | Removal proof fails for |
|---|---|---|---|
| amsterdam-registry | 4/4 | 2/6 | none |
| vienna-wheel | 2/4 | 0/6 | spy (won without), infiltrator (no ability step) |
| night-zoo | 2/4 | 2/6 | marksman (won without), spy and infiltrator (no ability step) |
| last-connection | 4/4 | 6/6 | technician (won without), infiltrator (no ability step) |

Point 4 asks for 3 sloppy games of 6; Amsterdam also lasts only 1.3 times as long as the original.

Tried without success: a fixed sentry watching the objective of a specialist. It made the proof sharper but the mission far harder to win.

## What changes

- Format: a variant file and its schema; events and hidden objectives in the mission.
- World: events fired from the state, the same on every replay. What they change is part of the state (fired events, warnings, hidden objectives shown, extraction, patrols), with defaults for older saves so that `SAVE_VERSION` need not rise. Guests receive it with the state ([ADR 0009](adr/0009-guests-receive-the-state-not-the-orders.md)).
- Reinforcements come only once today. An event needs its own call, apart from the alarm's.
- Interface: the choice on the card, the radio message and countdown, the new objective on the map and in the list.
- Simulated player: replans at a warning; the removal proof in `tools/missions`.
- The originals and their recorded games must replay identically.
- Glossary: add **Variant** and **Event**. Change **Disabled**, which says "for good" while an event can rearm.

## Left out of the pilot

The editor, voices for radio messages, lights going out, new optional objectives for killing nobody or never being recognised (the bloodless and ghost medals cover them).

## Open

- The content of each variant: its two events and its dependencies.
