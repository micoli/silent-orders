# Sight is exact in three dimensions, paths stay on a grid

A roof or a watchtower only makes sense if a guard sees the ground from its edge and not through its floor, and if a low crate hides who crawls and not who stands. Sight is therefore a ray in three dimensions against the walls, with their height, and the floors. Paths need no such precision: each level has a grid of half cells telling where a body fits, ladders and stairs join the grids, and the result is straightened against the real walls.

Sight in Heist City was a mix of both on a single level, so neither its sight nor its paths are reused; its polygon and segment geometry is.

## Considered Options

- Everything on the grid: simpler, but the edge of a roof and a low cover would be wrong by up to half a cell, where players look the closest.
- A navigation mesh: smoother paths, but heavy to build for maps that the editor changes all the time.

## Consequences

- Walls are thin, 0.2 cells, and a door is at least one cell wide.
- A ray is tested against every wall of the map, without an index. This is to be measured again with 25 guards in step 3.
