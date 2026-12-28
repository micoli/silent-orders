import { describe, expect, it } from 'vitest'
// @ts-expect-error a script without types
import { buildMission } from '../../tools/missions/author.mjs'
import { definitionSchema } from '../../tools/missions/definition'
import { CATALOG } from '../shared/mission/catalog'
import { missionProblems } from '../shared/mission/check'
import { compartmentAt, compile, fits, isInSpace } from '../shared/mission/compile'
import { missionOf, planOf } from '../shared/mission/mission.fixture'
import { type MissionJson, missionSchema, type SpecialistKind } from '../shared/mission/schema'
import { canSee } from '../shared/space/sight'
import { TICK_SECONDS, VACUUM } from '../shared/world/rules'
import { chestAt, eyeOf } from '../shared/world/specialist'
import { World } from '../shared/world/world'
import { diagnose, explain } from './diagnosis'
import { type Click, playThrough, STEADY } from './player'
import { rushThrough } from './rush'
import { type Walkthrough, walkthroughProblems } from './walkthrough'

const AIRLESS = { era: '2350', faction: 'tharsis', airless: true }
const SIZE = { width: 26, height: 18 }
const at = (x: number, y: number) => ({ level: 0, x, y })
const room = (name: string, x: number, y: number, width: number, height: number) => ({ name, shape: { x, y, width, height } })
const airlock = (from: [number, number], to: [number, number]) => ({ kind: 'airlock', from: at(...from), to: at(...to) })
const sentry = (x: number, y: number, facing: number) => ({ kind: 'sentry', patrol: [{ ...at(x, y), wait: 0, facing }] })
const member = (specialist: SpecialistKind, x: number, y: number) => ({ specialist, start: at(x, y) })
const exit = (x: number, y: number) => ({ level: 0, shape: { x, y, width: 4, height: 4 } })

const PLAY_MS = 60_000

const play = (plan: object, walk: Walkthrough) => playThrough(missionOf(plan, SIZE), walk, STEADY, 1)

// Gives the orders again, and looks at the world at every tick.
const watch = (plan: object, clicks: Click[], seconds: number, look: (world: World) => void) => {
  const world = new World(missionOf(plan, SIZE))
  let next = 0
  for (let tick = 0; tick < seconds / TICK_SECONDS && world.outcome === 'playing'; tick++) {
    while (clicks[next]?.tick === tick) {
      const { who, command } = clicks[next++]!
      world.order(who, command)
    }
    world.step(TICK_SECONDS)
    look(world)
  }
}

const who = (world: World, kind: SpecialistKind) => world.specialists.find((each) => each.kind === kind)!

describe('the railgun of the simulated player', () => {
  const plan = {
    ...AIRLESS,
    levels: [{ rooms: [room('post', 8, 4, 10, 8)], walls: [{ from: [13, 4], to: [13, 10] }] }],
    links: [airlock([7, 8], [9, 8])],
    team: [member('marksman', 4, 8), member('infiltrator', 4, 10)],
    guards: [sentry(16, 6, 0)],
    extraction: exit(1, 1),
  }
  const walk: Walkthrough = [
    { who: 'infiltrator', go: [15.5, 11] },
    { who: 'marksman', railgun: 0 },
  ]

  it(
    'shoots through an inner wall at a guard a teammate watches',
    () => {
      const { world, clicks, failure } = play(plan, walk)
      expect(failure).toBeNull()
      expect(world.guards[0]!.condition).toBe('dead')

      let sawWhenShooting: boolean | undefined
      watch(plan, clicks, 200, (replayed) => {
        const guard = replayed.guards[0]!
        if (sawWhenShooting !== undefined || guard.condition !== 'dead') return
        sawWhenShooting = canSee(replayed.mission, eyeOf(who(replayed, 'marksman')), chestAt(guard))
      })
      expect(sawWhenShooting).toBe(false)
    },
    PLAY_MS,
  )
})

describe('a breach by the simulated player', () => {
  const plan = {
    ...AIRLESS,
    levels: [{ rooms: [room('post', 8, 6, 6, 6), room('shelter', 17, 6, 4, 6)] }],
    links: [airlock([7, 9], [9, 9]), airlock([16, 9], [18, 9])],
    panels: [{ level: 0, from: [10, 6], to: [12, 6] }],
    team: [member('sapper', 4, 9), member('infiltrator', 4, 11)],
    guards: [sentry(11, 10, 90)],
    extraction: exit(1, 1),
  }

  it(
    'shelters with air during the fuse and the seconds after it',
    () => {
      const { world, clicks, failure, lowest } = play(plan, [{ who: 'sapper', breach: 0 }])
      expect(failure).toBeNull()
      expect(world.breaches).toEqual([0])
      expect(world.killed).toBe(1)
      expect(lowest.sapper).toBeGreaterThanOrEqual(VACUUM.supply / 4)

      let breachedAt: number | undefined
      const sheltered: boolean[] = []
      watch(plan, clicks, 200, (replayed) => {
        if (!replayed.breaches.length) return
        breachedAt ??= replayed.time
        if (replayed.time <= breachedAt + VACUUM.venting) sheltered.push(compartmentAt(replayed.mission, who(replayed, 'sapper')) !== null)
      })
      expect(sheltered.length).toBeGreaterThan(0)
      expect(sheltered.every(Boolean)).toBe(true)
    },
    PLAY_MS,
  )
})

describe('the diver of the simulated player', () => {
  const plan = {
    ...AIRLESS,
    levels: [{ rooms: [room('bay', 2, 6, 8, 8)], surfaces: [{ kind: 'space', shape: { x: 0, y: 0, width: 26, height: 6 } }] }],
    links: [airlock([5, 7], [5, 5]), airlock([9, 12], [11, 12])],
    team: [member('diver', 4, 10), member('infiltrator', 6, 10)],
    guards: [sentry(16, 6.5, 90)],
    extraction: exit(12, 12),
  }

  it(
    'drags a guard out from open space, through its airlock',
    () => {
      const { world, clicks, failure } = play(plan, [{ who: 'diver', drown: 0 }])
      expect(failure).toBeNull()
      expect(world.guards).toEqual([])

      let went = false
      watch(plan, clicks, 200, (replayed) => {
        went ||= isInSpace(replayed.mission, who(replayed, 'diver'))
      })
      expect(went).toBe(true)
    },
    PLAY_MS,
  )
})

describe('the air of the simulated player', () => {
  // Two rooms 16 cells of vacuum apart, with a station in the far one.
  const plan = {
    ...AIRLESS,
    levels: [{ rooms: [room('west', 1, 4, 5, 8), room('east', 20, 6, 4, 6)] }],
    links: [airlock([5, 9], [7, 9]), airlock([19, 9], [21, 9])],
    airStations: [at(23, 7)],
    team: [member('spy', 3, 8), member('infiltrator', 3, 10)],
    extraction: { level: 0, shape: { x: 1.2, y: 4.2, width: 4.5, height: 2.5 } },
  }
  const walk: Walkthrough = [{ who: 'spy', go: [22, 9] }]

  it(
    'fills up on its own when the air left is not enough',
    () => {
      const { world, clicks, failure, lowest } = play({ ...plan, air: 14 }, walk)
      expect(failure).toBeNull()
      expect(clicks.some(({ command }) => command.do === 'refill')).toBe(true)
      expect(Math.min(lowest.spy!, lowest.infiltrator!)).toBeGreaterThanOrEqual(3.5)
      expect(world.outcome).toBe('won')
    },
    PLAY_MS,
  )

  it(
    'gives up rather than go short, and says that air was missing',
    () => {
      const mission = missionOf({ ...plan, air: 8, airStations: [] }, SIZE)
      const { failure, lowest } = playThrough(mission, walk, STEADY, 1)
      expect(failure?.reason).toBe('has not enough air to get there')
      expect(lowest.spy).toBeGreaterThanOrEqual(2)
      expect(explain(diagnose(mission, walk, failure!)).join('\n')).toContain('lost for air')
    },
    PLAY_MS,
  )

  it('does not count a game won by rushing when someone runs short', () => {
    const rushed = (air: number) => rushThrough(missionOf({ ...plan, air }, SIZE), walk).outcome
    expect(rushed(60)).toBe('won')
    expect(rushed(8)).toBe('lost')
  })
})

describe('the hack of the simulated player', () => {
  // A hall with an alarm box, then a store behind a locked door.
  const plan = {
    ...AIRLESS,
    levels: [
      {
        rooms: [room('hall', 8, 4, 6, 10), room('store', 14, 4, 6, 10)],
        doors: [{ from: [14, 8], to: [14, 9.5], locked: true }],
      },
    ],
    links: [airlock([7, 9], [9, 9])],
    alarms: [at(11, 5)],
    team: [member('technician', 4, 9), member('infiltrator', 4, 11)],
    extraction: exit(1, 1),
  }

  it(
    'disables alarms and locks from afar, and locks airlocks',
    () => {
      const { world, clicks, failure } = play(plan, [
        { who: 'technician', hack: { alarm: 0 } },
        { who: 'technician', hack: { lock: 0 } },
        { who: 'technician', hack: { airlock: 0 } },
        { who: 'technician', hack: { airlock: 0 } },
      ])

      expect(failure).toBeNull()
      expect(clicks.filter(({ command }) => command.do === 'hack')).toHaveLength(4)
      expect(world.deadAlarms.map(({ alarm }) => alarm)).toEqual([0])
      expect(world.unlocked).toEqual([0])
      expect(world.lockedAirlocks).toEqual([])
    },
    PLAY_MS,
  )

  it(
    'takes a locked airlock for no way at all',
    () => {
      const { failure } = play(plan, [
        { who: 'technician', hack: { airlock: 0 } },
        { who: 'infiltrator', go: [11, 9] },
      ])

      expect(failure).toMatchObject({ step: 1, reason: 'sees no way' })
    },
    PLAY_MS,
  )
})

describe('the steps of an era', () => {
  const definition = (era: string, walkthrough: object[]) => {
    const {
      format: _,
      rank: __,
      par: ___,
      levels,
      ...json
    }: MissionJson = planOf({
      era,
      ...(era === '2350' && { faction: 'tharsis' }),
    })
    return definitionSchema.safeParse({ ...json, levels: levels.map((level) => ({ ...level, rooms: [] })), walkthrough })
  }

  it('refuses the abilities that an era replaced or has not yet', () => {
    expect(walkthroughProblems('2350', [{ who: 'marksman', snipe: 0 }])).toHaveLength(1)
    expect(walkthroughProblems('2350', [{ who: 'technician', disable: { alarm: 0 } }])).toHaveLength(1)
    expect(walkthroughProblems('2020s', [{ who: 'marksman', railgun: 0 }])).toHaveLength(1)
    expect(definition('2350', [{ who: 'spy', snipe: 0 }]).success).toBe(false)
    expect(definition('2020s', [{ who: 'spy', hack: { airlock: 0 } }]).success).toBe(false)
    expect(definition('2350', [{ who: 'spy', refill: 0 }]).success).toBe(true)
  })

  it(
    'stops the simulated player before its first order',
    () => {
      const { failure, clicks } = playThrough(missionOf(), [{ who: 'spy', breach: 0 }], STEADY, 1)
      expect(failure?.reason).toContain('there is no breach')
      expect(clicks).toEqual([])
    },
    PLAY_MS,
  )
})

describe('the definition of a mission of 2350', () => {
  const definition = {
    ...AIRLESS,
    id: 'test',
    name: { fr: 'Test', en: 'Test' },
    ...SIZE,
    air: 45,
    levels: [
      {
        rooms: [{ ...room('bay', 2, 6, 8, 8), type: 'store' }],
        surfaces: [{ kind: 'space', shape: { x: 0, y: 0, width: 26, height: 6 } }],
        scatter: [{ model: 'crate', count: 12 }],
      },
    ],
    links: [airlock([5, 7], [5, 5]), airlock([9, 12], [11, 12])],
    airStations: [at(16, 9)],
    team: [member('diver', 4, 10), member('infiltrator', 6, 10)],
    extraction: exit(12, 12),
    walkthrough: [{ who: 'infiltrator', refill: 0 }],
  }

  it('is built with its air, its airlock onto open space and no scenery adrift', () => {
    const { json, problems } = buildMission({ CATALOG, compile, fits, missionProblems, missionSchema }, definition)

    expect(problems).toEqual([])
    expect(json).toMatchObject({ airless: true, air: 45, airStations: [at(16, 9)] })
    expect(json.links).toEqual(definition.links)
    expect(json.levels[0].furniture.filter(({ model, y }: { model: string; y: number }) => model === 'crate' && y < 6)).toEqual([])
  })
})
