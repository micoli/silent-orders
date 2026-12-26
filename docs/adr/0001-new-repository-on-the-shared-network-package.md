# A new repository on the shared network package

United Freedom Shadows starts from an empty repository that depends on `@micoli/p2p-game` for the network, and copies only the parts it needs of the engine and building editor of Heist City, itself derived from Masquerader. Heist City is the closer source: it already has patrols, routines, roles and per-player visibility.

## Considered Options

- Forking Masquerader: its votes, tasks and monsters would all have to be removed.
- Forking Heist City: keeps the history, but also the leftovers its own ADR 0017 describes.
- Extracting a shared engine and editor package: the map format is about to change deeply here, which would break the other games.
