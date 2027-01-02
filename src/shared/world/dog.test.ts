import { describe, expect, it } from 'vitest'
import { missionProblems } from '../mission/check'
import { compile } from '../mission/compile'
import kennel from '../mission/drafts/kennel.json'
import { missionSchema } from '../mission/schema'
import { bodyAt } from './body'
import { abilitiesOf } from './commands'
import { zoneOf } from './guard'
import { World } from './world'

const json = missionSchema.parse(kennel)

const open = (crowds: (typeof json)['crowds'] = []) => {
  const mission = compile({
    ...json,
    crowds,
    guards: [{ kind: 'sentry', followers: 0, patrol: [{ level: 0, x: 20, y: 20, wait: 0, facing: 0 }] }],
    dogs: [{ master: 0 }],
  })
  const world = new World(mission)
  const [master, dog] = world.guards as [World['guards'][number], World['guards'][number]]
  return { world, master, dog }
}

const run = (world: World, seconds: number) => {
  for (let i = 0; i < seconds * 20; i++) world.step(1 / 20)
}

describe('dogs', () => {
  it('leaves the draft without a problem', () => {
    expect(missionProblems(json)).toEqual([])
  })

  it('sees someone lying down at 12 cells and someone upright at 15, over half a turn', () => {
    const { world, dog } = open()
    const at = (x: number, y: number) => bodyAt({ level: 0, x: dog.x + x, y: dog.y + y })
    expect(zoneOf(world.mission, dog, at(11.5, 0), true)).toBe('near')
    expect(zoneOf(world.mission, dog, at(14.5, 0), false)).toBe('far')
    expect(zoneOf(world.mission, dog, at(0, 8), true)).toBe('near')
    expect(zoneOf(world.mission, dog, at(-8, 0), false)).toBeNull()
  })

  it.each([
    ['a uniform', { uniform: 'officer' as const }, undefined],
    [
      'passers-by',
      {},
      [
        {
          route: [
            { level: 0, x: 24, y: 19, wait: 1000 },
            { level: 0, x: 24, y: 27, wait: 0 },
          ],
          members: 4,
          gap: 0.8,
        },
      ],
    ],
  ])('is not fooled by %s', (_, worn, crowds) => {
    const { world, dog } = open(crowds)
    const who = world.specialists[0]!
    Object.assign(who, { level: 0, x: 24, y: 20, waiting: false, ...worn })
    run(world, 1)
    expect(dog.detection).toBeGreaterThan(0)
  })

  it('leaves its master for a steak, and sleeps for good', () => {
    const { world, master, dog } = open()
    world.steaks.push({ level: 0, x: 14, y: 20, dog: null, eaten: 0 })
    run(world, 10)
    expect(dog.condition).toBe('stunned')
    expect(world.steaks).toEqual([])
    expect(master.condition).toBe('up')
    run(world, 200)
    expect(dog.condition).toBe('stunned')
  })

  it('cannot be killed', () => {
    const { world, dog } = open()
    world.charges.push({ level: 0, x: dog.x, y: dog.y, panel: undefined, objective: 0, left: 0.01 })
    run(world, 1)
    expect(dog.condition).not.toBe('dead')
  })

  it('gives the handler hands and steaks, but no blade nor firearm', () => {
    const abilities = abilitiesOf('handler', '1943')
    expect(abilities).toEqual(expect.arrayContaining(['steak', 'stun', 'tie', 'gag', 'carry', 'take']))
    expect(abilities).not.toContain('shoot')
    expect(abilities).not.toContain('knife')
    expect(abilitiesOf('handler', '2350')).not.toContain('steak')
  })
  it('lets whoever carries people carry a sleeping dog', () => {
    for (const kind of ['infiltrator', 'handler'] as const) {
      const { world, dog } = open()
      const who = world.specialists.find((each) => each.kind === kind)!
      Object.assign(who, { x: dog.x - 1, y: dog.y })
      dog.condition = 'stunned'
      run(world, 0.1)
      expect(
        world.targetsFor(kind, 'carry').map(({ target }) => target),
        kind,
      ).toContainEqual({ guard: dog.id })
    }
  })
})
