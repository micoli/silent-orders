# Producing a mission from [ideas.md](ideas.md)

Notes taken while making The pianist and Before dawn, for the next ones. The steps themselves are in the [new-mission skill](../.claude/skills/new-mission/SKILL.md); the format is in [tools/missions](../tools/missions/README.md).

## Start from the moves of the specialists

Used for Before dawn, in about twenty minutes.

1. Write who goes where and in which order, each move with its reason (a way in, a disguise, a fence to cut).
2. Put at each move the obstacle it answers: the lock, the sentry, the restricted zone. Fill up to the guard count of the idea only then.
3. Write the definition and its walkthrough together, with the ways back and the bodies to hide.
4. For the evolved version, check that every ability is enforced by the map: an unlocked door beside the fence to cut, or an unwatched objective, fails the removal proof.

## Order that worked

1. Check the engine needs of the idea in the code before writing anything.
2. Write the definition from a short Python script (helpers for spots, guards and rooms), so that a change of layout is one `sed` away.
3. `missions:make -- --fast <id>` (`SECONDS=200` for a long one) until it wins.
4. `missions:make -- <id>` in the background: it tunes by itself.
5. Write the variant while it runs, then **renumber its guards** from the tuned definition.
6. `missions:variant -- --quick <id>`, then the full proof.

## Engine facts the ideas do not tell

- A ward standing in an escort zone is safe and cannot be led any further. Use `"passing": true` for a stop on the way (added for The pianist).
- `relief` does not redirect a vehicle: its crew follows the patrol of the vehicle. Move foot patrols instead.
- `reach` objectives are met by specialists only, never by wards.
- Only the step that fails is diagnosed, and `--fast` writes nothing in `.playtest`.
- A `drop` made by the tuner shifts the guard numbers of the definition's walkthrough (done by the tool) but not those of a variant (`relief`, walkthrough): redo them by hand.

## Layout traps

- Both ends of stairs need two different, free spots.
- A sentry facing a door or a gap in a fence blocks it all game: prefer a patroller with a long way, or face the sentry aside.
- After a `snipe`, send the marksman (and an idle sapper) to a quiet corner with a `go`: those left where they acted get caught.
- An evolved extraction on the far side of the map loses games on the way back: keep the new one within reach of the last objective.
- A guard moved by `relief` walks across the map to the new patrol, and may run into the team on the way.
- A `time` trigger must fire within the won game: set it well under the length of the original.
