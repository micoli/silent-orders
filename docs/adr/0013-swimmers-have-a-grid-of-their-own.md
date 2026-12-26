# Swimmers have a grid of their own

Paths were searched on one grid for everyone ([ADR 0006](0006-exact-sight-and-paths-on-a-grid.md)). The diver enters water, which stops all the others, so each level now holds two grids: `free`, where anyone fits, and `swim`, the same with water added. A path is asked for with what the walker can do, `{ climbs, swims }`.

## Considered Options

- One grid with a kind for each node: a node near a bank is free for a swimmer and not for a walker, whose body would hang over the water, so one value would not do.
- Links between land and water, as for ladders: an author would have to place them, and the diver could only get in there.

## Consequences

- Levels without water share a single grid: they cost nothing more, and their recorded games are unchanged.
- Water costs more than land, in proportion to its speed. A path is never straightened across a bank.
- Cutting a fence or unlocking a door updates both grids.
- Boats will need a third grid, with room for a hull.
