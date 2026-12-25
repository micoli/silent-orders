# Silent Orders

Real-time infiltration in the browser: one to six players lead a team of specialists through hand-made missions. Work in progress; see the [specification](docs/spec.md), the [playtest report](docs/playtest.md), the [glossary](GLOSSARY.md) and the [decisions](docs/adr).

## Development

Requires Node.js 24 or later.

```bash
npm install
```

| Command | What it does |
|---|---|
| `npm run dev` | The game on http://localhost:5260 |
| | The mission editor on http://localhost:5260/editor.html |
| `npm run phone` | The game on the local network, port 5261; stop `npm run dev` first |
| `npm run models` | Regenerates the 3D models of `public/models` from `tools/props` |
| `npm run playtest` | Plays every mission like one person would and keeps a won game of each; `-- mill embassy` for some only |
| `npm test` | Rules, without a browser |
| `npm run lint`, `npm run build` | Checks before finishing a change |

## Layout

- `src/shared`: the rules, in pure TypeScript. `mission` is the format, its check and the missions; `space` the paths and sight; `world` the state of a mission.
- `src/net`: the shared game run by the host (`MissionGame`) and the sessions, on top of [p2p-game](https://github.com/micoli/p2p-game).
- `src/playtest`: a player that gives one order at a time, late and slightly off, to prove that a mission can be won alone. `walkthroughs` holds its idea of each mission, `solutions` the games it won.
- `src/game`: rendering, gestures, and `Play`, which links one player's view to the world.
- `src/editor`: the mission editor, for development only. `tools/dev` gives it access to the mission files.
- `tools/props`: the low-poly models, written in TypeScript as boxes and cylinders. Their footprints are in `src/shared/mission/catalog.ts`.
- `src/ui`: the React interface. Player-facing strings are in `src/i18n`.

To try a shared game on one computer, open `http://localhost:5260/?tabs` in two tabs: they talk to each other without any network. The local network is served over HTTPS with a self-signed certificate, which browsers require for peer connections.

Keyboard: `1` to `6` select a specialist, `C` crawls, `F` fires, `X` takes, `H` heals and `R` revives; `K`, `T` and `G` knife, stun and carry; `U`, `Y` and `Z` take a uniform, talk and throw a stone; `W`, `A`, `D` and `S` cut, trap, set a charge and throw a grenade. `L` prepares a plan and `Space` launches it, `F5` saves and `F9` loads, `Enter` confirms and `Escape` cancels, `P` pauses, `B` shows the vision cones, `V` what the specialist sees, `Q` and `E` turn the view, `Page Up` and `Page Down` change level.
