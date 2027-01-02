import { describe, expect, it } from 'vitest'
import { DATED, inEra, isDrawnIn } from '../../src/game/eras'
import { JOINTS } from '../../src/game/pose'
import { VARIANTS, variantName } from '../../src/game/variants'
import { CATALOG, GROUPS, ITEMS } from '../../src/shared/mission/catalog'
import { ERAS, SPECIALISTS } from '../../src/shared/mission/schema'
import { VEHICLES } from '../../src/shared/mission/vehicles'
import { triangleCount } from './mesh'
import { FURNITURE, MODELS } from './models'

// Every drawing of every piece of furniture, for each era and each variant.
const DRAWN = [...CATALOG].flatMap(([name, model]) => {
  const variants = Array.from({ length: VARIANTS[name] ?? 1 }, (_, i) => variantName(name, i))
  const drawings = new Set([...variants, ...ERAS.map((era) => inEra(name, era))])
  return [...drawings].map((drawn) => ({ name, drawn, ...model }))
})

const extent = (name: string, axis: 0 | 1 | 2) => {
  const values = MODELS[name]!().flatMap(({ vertices }) => vertices.map((vertex) => vertex[axis]))
  return [Math.min(...values), Math.max(...values)] as const
}
// Those whose arms, blades, leaves or roof reach over people.
const OVERHANGING = ['crane', 'flag', 'missile', 'radar', 'helicopter', 'drone', 'tank', 'field-gun', 'satellite-dish', 'tree', 'pine', 'snowy-pine', 'dead-tree', 'palm', 'lamppost', 'camera', 'signpost', 'antenna', 'hut', 'cottage', 'market', 'rails', 'graves', 'fighter', 'jet', 'cargo-plane', 'excavator', 'robot-arm', 'baobab', 'acacia', 'jungle-tree', 'banana-tree', 'bamboo', 'round-hut', 'cafe-table', 'mango-tree', 'jacaranda'] // biome-ignore format: a list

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

  it('has a model of each dated one for every era', () => {
    for (const name of DATED)
      for (const era of ERAS.filter((era) => isDrawnIn(name, era))) expect(MODELS[inEra(name, era)], `${name} in ${era}`).toBeDefined()
  })
})

describe('the drawings of 2350', () => {
  const OWN = ['airlock', 'air-station', 'hull-panel', 'hull-panel-broken', 'crater', 'dome', 'shuttle', 'greenhouse', 'torus-reactor', 'rover'] // biome-ignore format: a list

  it('are within the budget', () => {
    for (const name of OWN) expect(triangleCount(MODELS[name]!()), name).toBeLessThanOrEqual(4000)
  })

  it('hides behind the shuttle as much as behind the plane it replaces', () => {
    const { width, depth, cover, solid } = CATALOG.get('jet')!
    expect(CATALOG.get('shuttle')).toMatchObject({ width, depth, cover, solid })
  })

  it('has the parts of the airlock the game moves, its front hatch at -Y', () => {
    const at = new Map(MODELS.airlock!().flatMap(({ node }) => (node ? [[node.name, node.pivot]] : [])))
    expect([...at.keys()].sort()).toEqual(['bar', 'beacon', 'hatch-back', 'hatch-front'])
    expect(at.get('hatch-front')![1]).toBeLessThan(0)
    expect(at.get('hatch-back')![1]).toBeGreaterThan(0)
  })

  it('stretches panels from two cells and one unit of height, and leaves a hole in a broken one', () => {
    expect(extent('hull-panel', 0)).toEqual([expect.closeTo(-1), expect.closeTo(1)])
    expect(extent('hull-panel', 2)).toEqual([expect.closeTo(0), expect.closeTo(1)])
    const tall = MODELS['hull-panel-broken']!().flatMap(({ vertices }) => vertices.filter(([x, , z]) => Math.abs(x) < 0.3 && z > 0.45))
    expect(tall).toEqual([])
  })
})

describe('the people and vehicles of 2350', () => {
  const RANKS = ['guard', 'officer'].flatMap((rank) => ['alliance', 'tharsis'].map((faction) => `${rank}-${faction}`))
  const GUARDS = RANKS.flatMap((name) => [`${name}-2350`, `${name}-suit-2350`])
  const PEOPLE = [...SPECIALISTS.filter((kind) => isDrawnIn(kind, '2350')).map((kind) => inEra(kind, '2350')), ...GUARDS]
  const nodes = (name: string) => new Set(MODELS[name]!().flatMap(({ node }) => (node ? [node.name] : [])))

  it('are within the budget', () => {
    for (const name of [...PEOPLE, ...DATED.filter((model) => isDrawnIn(model, '2350')).map((model) => inEra(model, '2350'))]) {
      expect(triangleCount(MODELS[name]!()), name).toBeLessThanOrEqual(4000)
    }
  })

  it('has the joints the poses need, pivoting where those of the 2020s do', () => {
    const pivots = (name: string) =>
      Object.fromEntries(
        MODELS[name]!().flatMap(({ node }) => (node && JOINTS.includes(node.name as never) ? [[node.name, node.pivot]] : [])),
      )
    const known = pivots('guard-2020s')
    expect(Object.keys(known).sort()).toEqual([...JOINTS].sort())
    for (const name of PEOPLE) expect(pivots(name), name).toEqual(known)
  })

  it('holds the same things as in the 2020s', () => {
    const held = (name: string) => ['rifle', 'pistol', 'knife'].filter((thing) => nodes(name).has(thing))
    for (const kind of SPECIALISTS.filter((kind) => isDrawnIn(kind, '2350')))
      expect(held(`${kind}-2350`), kind).toEqual(held(`${kind}-2020s`))
    for (const name of GUARDS) expect(held(name), name).toEqual(held(name.startsWith('guard') ? 'guard-2020s' : 'officer-2020s'))
  })

  // The volume of a suited head and its pack shows in how far the drawing reaches around the head and behind the back.
  it('closes the head of a suited guard in a helmet, with a pack on their back', () => {
    const reach = (name: string) => {
      const parts = MODELS[name]!()
      const head = parts.filter(({ node }) => node?.name === 'head').flatMap(({ vertices }) => vertices)
      const back = parts.filter(({ node }) => node?.name === 'torso').flatMap(({ vertices }) => vertices)
      return { head: Math.max(...head.map(([x]) => x)), back: Math.max(...back.map(([, y]) => y)) }
    }
    for (const name of RANKS) {
      expect(reach(`${name}-suit-2350`).head, name).toBeGreaterThan(0.18)
      expect(reach(`${name}-suit-2350`).back, name).toBeGreaterThan(reach(`${name}-2350`).back + 0.05)
    }
  })

  it('draws the two factions and the two ranks by shapes, not by colours alone', () => {
    const shape = (name: string) => JSON.stringify(MODELS[name]!().map(({ vertices }) => vertices))
    expect(new Set(GUARDS.map(shape)).size).toBe(GUARDS.length)
  })

  it('has seats where the riders of the jeep sit', () => {
    const tops = MODELS['jeep-2350']!().map(({ vertices }) => [0, 1, 2].map((axis) => vertices.map((vertex) => vertex[axis]!)))
    for (const { right, ahead, height } of VEHICLES.jeep!.seats) {
      const under = tops.filter(([x, y, z]) => {
        const holds = (values: number[], at: number) => Math.min(...values) <= at && Math.max(...values) >= at
        return holds(x!, right) && holds(y!, -ahead) && Math.abs(Math.max(...z!) - height!) < 0.1
      })
      expect(under.length, `${right} ${ahead}`).toBeGreaterThan(0)
    }
  })
})
