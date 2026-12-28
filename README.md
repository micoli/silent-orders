# United Freedom Shadows

Real-time infiltration in the browser: one to six players lead a team of specialists through hand-made missions. Work in progress; see the [specification](docs/spec.md), the [playtest report](docs/playtest.md), the [glossary](GLOSSARY.md) and the [decisions](docs/adr).

## Development

Requires Node.js 24 or later. [mise](https://mise.jdx.dev) provides gitleaks, which looks for secrets before each commit.

```bash
npm install
```

| Command | What it does |
|---|---|
| `npm run dev` | The game on http://localhost:5260 |
| | The mission editor on http://localhost:5260/editor.html |
| | The listening page, to keep or reject each sound, on http://localhost:5260/sounds.html |
| `npm run phone` | The game on the local network, port 5261; stop `npm run dev` first |
| `npm run models` | Regenerates the 3D models of `public/models` from `tools/props` |
| `npm run sounds` | Regenerates the sounds of `public/sounds` from `tools/sounds` and `src/sound/lines.json`, with Docker; `-- voices/spy` for some only |
| `npm run narration` | Reads aloud the briefings and contexts that are new or changed, into `public/sounds/narration`, with the `.venv` of `tools/qwen3-tts-apple-silicon` (Apple silicon only); `-- bank museum --lang fr` for some only |
| `npm run playtest` | Plays every mission like one person would and keeps a won game of each; `-- mill embassy` for some only, which is much faster |
| `npm run missions:build` | Writes missions from their definitions, see [tools/missions](tools/missions/README.md); `missions:make` also plays and reviews them, `missions:tune` eases one that cannot be won, `missions:rank` orders them all by difficulty |
| `npm test` | Rules, without a browser |
| `npm run lint`, `npm run build` | Checks before finishing a change |

## Releases

Every push to `main` is checked, deployed to https://micoli.github.io/silent-orders/ and released under an operation name, such as `2026.12.25.01-silent-falcon`. An open page looks for a newer release at start, when it comes back to the front and every ten minutes, and offers to load it on the title screen.

The release note is written in the body of the pull request with `node tools/release/publishNote.ts pull <number> <note.json>`, or afterwards with `release <tag>`; the `release-note` skill tells how. The game shows it once after an update, and the title screen gives access to all of them.

## Installation as an app

The game is a PWA: it can be installed from the title screen, and once opened online it also starts offline to play alone. The service worker, `tools/pwa/worker.js`, exists only in the build, so try it with `npm run build && npx vite preview`. It asks the network first and uses its copy when there is no answer, so that a newer release is never hidden.

The icons of `public/icons` are drawn from `icon.svg`, and from `tools/pwa/icon-full.svg` for the two without rounded corners (`rsvg-convert -w 512 -h 512`).

## Layout

- `src/shared`: the rules, in pure TypeScript. `mission` is the format, its check and the missions; `space` the paths and sight; `world` the state of a mission.
- `src/net`: the shared game run by the host (`MissionGame`) and the sessions, on top of [p2p-game](https://github.com/micoli/p2p-game).
- `src/playtest`: a player that gives one order at a time, late and slightly off, to prove that a mission can be won alone. `walkthroughs` holds its idea of each mission, `solutions` the games it won.
- `src/game`: rendering, gestures, and `Play`, which links one player's view to the world.
- `src/editor`: the mission editor, for development only. `tools/dev` gives it access to the mission files.
- `tools/props`: the low-poly models, written in TypeScript as boxes and cylinders. People and vehicles have one drawing per era: the plain name is 1943, `-cold-war`, `-2020s` and `-2350` the others, the guards of 2350 also by faction and suit, and `src/game/eras.ts` lists them. Their footprints are in `src/shared/mission/catalog.ts`.
- `src/sound`: what is heard, told from the state of the world, and the only module that knows howler. `tools/sounds` makes the files: effects from noise and sines or cut from CC0 recordings, voices with Kokoro. `tools/narration` reads the texts of the missions aloud; they are played online only, being too heavy for the offline copy.
- `src/soundboard`: the listening page, for development only.
- `src/releases`: the release being played, the one online and the release notes. `tools/release` names the releases and publishes their notes.
- `src/monitoring`: errors and counts sent to Sentry. `mission.started` and `mission.won` carry `mission_name` and `mission_index`; lessons are not counted, and the host counts for a shared game. Off unless `VITE_SENTRY_DSN` is set at build time, which the CI reads from the repository variable of that name.
- `src/pwa`: the installation of the game and its start offline. `tools/pwa` builds the service worker.
- `src/ui`: the React interface. Player-facing strings are in `src/i18n`.

To try a shared game on one computer, open `http://localhost:5260/?tabs` in two tabs: they talk to each other without any network. The local network is served over HTTPS with a self-signed certificate, which browsers require for peer connections.

Keyboard: `1` to `6` select a specialist, `C` crawls, `F` fires, `X` takes, `H` heals and `R` revives; `M` loots; `K`, `T`, `N` and `G` knife, stun, tie up or gag, and carry; `U`, `Y` and `Z` take a uniform, talk and throw a stone; `W`, `A`, `D` and `S` cut, trap, set a charge and throw a grenade. `L` prepares a plan and `Space` launches it, `F5` saves and `F9` loads the last named save, `Enter` confirms and `Escape` cancels the ability being aimed, or else pauses and resumes, `P` pauses, `B` shows the vision cones, `V` what the specialist sees, `Q` and `E` turn the view, `Page Up` and `Page Down` change level.
