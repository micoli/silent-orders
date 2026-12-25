import { describe, expect, it } from 'vitest'
import { VARIANTS, variantName } from '../../src/game/variants'
import { CATALOG, GROUPS, ITEMS } from '../../src/shared/mission/catalog'
import { FURNITURE, MODELS } from './models'

// Every drawing of every piece of furniture, with the name of the piece.
const DRAWN = [...CATALOG].flatMap(([name, model]) =>
  Array.from({ length: VARIANTS[name] ?? 1 }, (_, i) => ({ name, drawn: variantName(name, i), ...model })),
)

const extent = (name: string, axis: 0 | 1 | 2) => {
  const values = MODELS[name]!().flatMap(({ vertices }) => vertices.map((vertex) => vertex[axis]))
  return [Math.min(...values), Math.max(...values)] as const
}
// Those whose arms, blades, leaves or roof reach over people.
const OVERHANGING = ['crane', 'flag', 'missile', 'radar', 'helicopter', 'drone', 'tank', 'field-gun', 'satellite-dish', 'tree', 'pine', 'snowy-pine', 'dead-tree', 'palm', 'lamppost', 'camera', 'signpost', 'antenna', 'hut', 'cottage', 'market', 'rails', 'graves'] // biome-ignore format: a list

describe('the catalogue', () => {
  it('lists every furniture model, and no other', () => {
    const made = GROUPS.reduce((sum, group) => sum + Object.keys(FURNITURE[group]).length, 0)
    // The alarm box is placed by the missions' alarms, not as furniture.
    expect(CATALOG.size).toBe(made - 1)
    for (const name of [...CATALOG.keys(), ...ITEMS]) expect(MODELS[name], name).toBeDefined()
    for (const { drawn } of DRAWN) expect(MODELS[drawn], drawn).toBeDefined()
  })

  it('keeps models inside their footprint and near its size', () => {
    const off = DRAWN.filter(({ name }) => !OVERHANGING.includes(name)).flatMap(({ drawn, width, depth }) =>
      (
        [
          [0, width],
          [1, depth],
        ] as const
      ).flatMap(([axis, size]) => {
        // biome-ignore format: axes
        const [from, to] = extent(drawn, axis)
        return Math.max(-from, to) < size / 2 + 0.12 && to - from > size * 0.7 ? [] : [`${drawn}: ${from} to ${to} for ${size}`]
      }),
    )
    expect(off).toEqual([])
  })

  it('hides no higher than what is drawn', () => {
    for (const { drawn, cover } of DRAWN) expect(extent(drawn, 2)[1], drawn).toBeGreaterThan(cover - 0.05)
  })
})
