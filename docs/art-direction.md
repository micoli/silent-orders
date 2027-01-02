# Art direction of the props

Low poly, flat shaded, grounded and adult: a thriller, not a toy. Reference: `sedan` in `tools/props/models/vehicles.ts`.

## Rules

- True proportions. Wheels, doors, seats and handles at the size a person would use them (a person is 1.7 high).
- No bare box as a body. Shape it with `hull` (chamfered cross-sections, `tools/props/hull.ts`); slanted bars with `strut`.
- Vehicle wheels: `roadWheels` (`wheels.ts`), in an arch cut by `lifted` (`hull.ts`).
- Break every large face: panel seams (`charcoal`, 0.008 thick), mouldings, frames, ribs, hinges, handles, latches.
- Open what is open: wheel arches, legs, railings, slats. Nothing seen through by mistake.
- The game looks from above: spend detail on the top and the upper half of the sides.
- One flat colour per part, two or three tones per model. Muted colours first; saturated ones only for signals.
- Glass is `pane`, bright metal `steel`, dull metal `iron`, shadowed insides and rubber `tyre`.
- Nothing thinner than 0.008; no two coplanar faces (they flicker).
- Original designs, no brand, no lettering.

## Budget

Aim for 300 to 900 triangles for a prop, 1000 to 2500 for a vehicle. Never above 4000.

## Must not change

- Export names, footprint (`src/shared/mission/catalog.ts`) and the height that hides (`cover`).
- `node` names and pivots, which the game animates.
- Seats of the vehicles one can ride (`src/shared/mission/vehicles.ts`).
- `kit.ts`, `hull.ts`, `mesh.ts`, `wheels.ts` and the palette: report what is missing instead.
