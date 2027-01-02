# Art direction of the props

Low poly, flat shaded, grounded and adult: a thriller, not a toy. It applies to every new or changed prop; people and dogs are drawn apart.

References, to read before drawing something of the same family:

| Family | File in `tools/props/` |
| --- | --- |
| road vehicle | `sedan` in `models/vehicles.ts` |
| rail, air, water | `locomotive`, `jet`, `freighter` in `models/vehicles.ts` |
| furniture | `models/office.ts` |
| street, shop fittings | `models/city.ts` |
| machinery, structures | `models/industry.ts` |
| small objects | `models/items.ts` |
| buildings | `hut`, `cottage` in `models/outdoors.ts`; `pagoda` in `models/tropics.ts` |
| plants, stones | `plants.ts`, `stones.ts` (built on `organic.ts`) |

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

## Finesse

A new prop has the same level of detail as its neighbours:

- A silhouette that names the thing from above, before any colour.
- Three scales of shape: the main volumes, the parts one would handle (doors, drawers, wheels, lids), then a few small accents (seams, bolts, handles, latches).
- Thickness everywhere: a top overhangs its body, a frame stands proud of its panel, a screen or a pane sits in a recess.
- Supports that touch the ground and join what they hold: nothing floats.
- A family shares its parts through a function of the file; variants differ in shape, not only in colour.

## Budget

Aim, not a limit, except the last one:

| Kind | Triangles |
| --- | --- |
| small object | 100 to 500 |
| prop, furniture | 300 to 1500 |
| tree, building | 600 to 3000 |
| vehicle | 1000 to 3000 |
| any model | never above 4000 |

## Shapes

- Shared: `box`, `cyl`, `oval`, `ball`, `lathe`, `tube` (`kit.ts`), `hull`, `strut`, `lifted` (`hull.ts`), `roadWheels` (`wheels.ts`), `organic.ts` for living and broken things (`smooth: false` for flat shading).
- `strut` goes flat when both ends share the same height: use a box or a bar for a horizontal member.
- `lathe` closes both ends: it makes no open ring.
- Already written in a model file; move to `hull.ts` or `kit.ts` before copying one again:

| Shape | Where |
| --- | --- |
| extruded outline | `extrude` (`outdoors.ts`), `slab` (`items.ts`, `city.ts`, `vehicles.ts`) |
| chamfered block | `slab`, `pad` (`office.ts`), `block` (`fittings.ts`) |
| open ring | `annulus` (`outdoors.ts`), `washer` (`items.ts`), `hoop` (`vehicles.ts`) |
| bar in any direction | `bar` (`military.ts`), `sweep` (`vehicles.ts`) |
| curved ribbon | `bent` (`military.ts`) |
| radial repeat | `around` (`city.ts`, `industry.ts`) |

## Check before done

1. `npm run models -- <kebab-names>`
2. `npx tsc --noEmit -p tools/props`, `npm run lint`, `npx vitest run tools/props`
3. `blender -b -P tools/props/render.py -- <out.png> <kebab-names>` (committed on the left, new on the right): look for holes, floating or crossing parts, flicker, lost identity.
4. See it in `npm run glb-viewer` beside a neighbour of the same family.

## Must not change

- Export names, footprint (`src/shared/mission/catalog.ts`) and the height that hides (`cover`).
- `node` names and pivots, which the game animates.
- Seats of the vehicles one can ride (`src/shared/mission/vehicles.ts`).
- `kit.ts`, `hull.ts`, `mesh.ts`, `wheels.ts` and the palette: report what is missing instead.
