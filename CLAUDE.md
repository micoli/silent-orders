# United Freedom Shadows

Real-time co-op infiltration game: TypeScript, React, three.js, Vite, Vitest, Biome. Domain terms: [GLOSSARY.md](GLOSSARY.md).

## Where to look

- `src/shared/` pure rules, no DOM
  - `world/` mission state: `world.ts`, `orders.ts`, `commands.ts`, `guardMind.ts`, `plan.ts`
  - `space/` paths and sight
  - `mission/` format: `schema.ts`, `check.ts`, `compile.ts`, `catalog.ts` (models, footprints)
- `src/game/` rendering, gestures: `play.ts`, `stage.ts`, `pose.ts`, `eras.ts`
- `src/net/` host-run shared game: `missionGame.ts`, `protocol.ts`
- `src/ui/` React; player strings in `src/i18n/texts.ts`
- `src/playtest/` simulated player: `player.ts`, `planner.ts`
- `src/sound/`, `src/editor/`, `src/releases/`, `src/monitoring/`, `src/pwa/`
- `tools/` generators: `missions/` (see its README), `props/` (3D models; new or changed models follow [docs/art-direction.md](docs/art-direction.md)), `sounds/`, `narration/`, `release/`

## Do not read or grep

Generated or bulk data: `public/`, `dist/`, `package-lock.json`, `src/playtest/{solutions,variants,walkthroughs}/`, `src/shared/mission/{missions,variants}/` (edit `tools/missions/definitions/`, then `npm run missions:build`).

Large docs in `docs/`: search them, do not load whole.

## Commands

- `npm test -- <file>`; full run: `nice npx vitest run --maxWorkers=3`
- `npm run lint`, `npm run format`, `npm run build`
- `npm run playtest -- <mission>`: never without a name (hours)
- `npm run dev`: http://localhost:5260
