import { describe, expect, it } from 'vitest'
import { FOLLOW_SECONDS, MEMORY_SECONDS, TEAM_SIGHT, TICK_SECONDS } from './rules'
import type { Specialist } from './specialist'
import { at, run, sentry, worldOf } from './world.fixture'

const team = (infiltrator: object, spy: object = at(1, 23)) => [
  { specialist: 'infiltrator', start: infiltrator },
  { specialist: 'spy', start: spy },
]
const place = (who: Specialist, x: number, y: number) => Object.assign(who, { x, y })

describe('detection', () => {
  const seconds = (gap: number, crawling = false) => {
    const world = worldOf({ team: team(at(5 + gap, 5)), guards: [sentry(5, 5, 0)] })
    if (crawling) world.toggleCrawl('infiltrator')
    run(world, 5, () => world.alerts > 0)
    return world.alerts ? world.time : null
  }

  it('takes half a second up close and two seconds from afar', () => {
    expect(seconds(4)).toBeCloseTo(0.5, 1)
    expect(seconds(10)).toBeCloseTo(2, 1)
    expect(seconds(13)).toBeNull()
  })

  it('misses who crawls in the far zone, not in the near one', () => {
    expect(seconds(10, true)).toBeNull()
    expect(seconds(4, true)).toBeCloseTo(0.5, 1)
  })

  it('spares who has not been given an order yet, and only them', () => {
    const world = worldOf({ team: team(at(9, 5), at(9, 6)), guards: [sentry(5, 5, 0)] })
    for (const who of world.specialists) who.waiting = true
    run(world, 5)
    expect(world.guards[0]!.detection).toBe(0)
    expect(world.played).toBeCloseTo(0)
    world.order('spy', { do: 'crawl' })
    run(world, 1)
    expect(world.alerts).toBe(1)
    expect(world.specialists[0]!.waiting).toBe(true)
    expect(world.played).toBeCloseTo(1)
  })

  it('ignores who stands behind', () => {
    const world = worldOf({ team: team(at(3, 5)), guards: [sentry(5, 5, 0)] })
    run(world, 5)
    expect(world.guards[0]!.detection).toBe(0)
  })

  it('stops a guard who glimpses someone, who then goes back to their patrol', () => {
    const patrol = [at(5, 5), at(5, 9)]
    const world = worldOf({ team: team(at(20, 20)), guards: [{ kind: 'patroller', patrol }] })
    const [guard] = world.guards
    run(world, 0.5)
    place(world.specialists[0]!, 5, 14.5)
    run(world, 3, () => guard!.state === 'suspicion')
    expect(guard!.state).toBe('suspicion')
    place(world.specialists[0]!, 20, 20)
    run(world, 25, () => guard!.state === 'calm')
    expect(guard!.state).toBe('calm')
    expect(world.alerts).toBe(0)
  })
})

describe('patrols', () => {
  it('walk their stops in a loop, wait there, and face the way asked', () => {
    const patrol = [at(5, 5, { wait: 1 }), at(9, 5, { wait: 2, facing: 90 }), at(9, 9)]
    const world = worldOf({ team: team(at(1, 22)), guards: [{ kind: 'patroller', patrol }] })
    const [guard] = world.guards
    run(world, 10, () => guard!.stop === 1 && !guard!.legs.length && guard!.wait > 0)
    expect(guard).toMatchObject({ x: 9, y: 5 })
    run(world, 1.5)
    expect(guard!.facing).toBeCloseTo(Math.PI / 2, 1)
    expect(guard).toMatchObject({ x: 9, y: 5 })
    run(world, 20, () => guard!.stop === 0)
    expect(guard!.stop).toBe(0)
  })

  it('keep their followers close', () => {
    const patrol = [at(5, 5), at(25, 5)]
    const world = worldOf({ team: team(at(1, 22)), guards: [{ kind: 'patroller', followers: 2, patrol }] })
    run(world, 12)
    const [leader, ...others] = world.guards
    for (const follower of others) expect(Math.hypot(follower.x - leader!.x, follower.y - leader!.y)).toBeLessThan(5)
  })

  it('go on with the follower when the leader falls', () => {
    const patrol = [at(5, 5), at(20, 5)]
    const world = worldOf({ team: team(at(1, 22)), guards: [{ kind: 'patroller', followers: 1, patrol }] })
    run(world, 2)
    world.fell(world.guards[0]!, 'dead')
    world.guards[0]!.found = true
    run(world, 14)
    expect(world.guards[1]!.x).toBeGreaterThan(12)
  })
})

describe('noise', () => {
  const hearing = (gap: number, running: boolean) => {
    const world = worldOf({ team: team(at(5 - gap, 5)), guards: [sentry(5, 5, 0)] })
    world.walkTo('infiltrator', at(5 - gap, 9), running)
    run(world, 0.5)
    return world.guards[0]!.state
  }

  it('gives away who runs close by, not who walks', () => {
    expect(hearing(3, true)).toBe('suspicion')
    expect(hearing(3, false)).toBe('calm')
  })

  it('does not carry further than five cells', () => {
    const world = worldOf({ team: team(at(5, 15)), guards: [sentry(5, 5, 270)] })
    world.walkTo('infiltrator', at(12, 15), true)
    run(world, 2)
    expect(world.guards[0]!.state).toBe('calm')
  })
})

describe('bodies', () => {
  it('are left by a knife or a fist from behind', () => {
    for (const [ability, condition] of [
      ['knife', 'dead'],
      ['stun', 'stunned'],
    ] as const) {
      // biome-ignore format: pairs
      const world = worldOf({ team: team(at(2, 5)), guards: [sentry(8, 5, 0)] })
      expect(world.order('infiltrator', { do: ability, target: { guard: 0 } })).toBe(true)
      run(world, 5)
      expect(world.guards[0]!.condition).toBe(condition)
      expect(world.alerts).toBe(0)
    }
  })

  it('can be made of a guard in alert by a knife, not by a fist', () => {
    const world = worldOf({ team: team(at(7, 5)), guards: [sentry(8, 5, 0)] })
    Object.assign(world.guards[0]!, { state: 'alert', unseen: 0 })
    expect(world.order('infiltrator', { do: 'stun', target: { guard: 0 } })).toBe(false)
    expect(world.order('infiltrator', { do: 'knife', target: { guard: 0 } })).toBe(true)
    run(world, 2)
    expect(world.guards[0]!.condition).toBe('dead')
  })

  it('are only for the infiltrator to make', () => {
    const world = worldOf({ team: team(at(2, 5), at(2, 6)), guards: [sentry(8, 5, 0)] })
    expect(world.order('spy', { do: 'knife', target: { guard: 0 } })).toBe(false)
  })

  it('alert the guard who sees them, unless they were carried away', () => {
    for (const hidden of [false, true]) {
      const world = worldOf({ team: team(at(1, 22)), guards: [sentry(5, 5, 0), sentry(9, 5, 0)] })
      world.fell(world.guards[1]!, 'dead')
      if (hidden) Object.assign(world.guards[1]!, { x: 5, y: 15 })
      run(world, 1)
      expect(world.alerts).toBe(hidden ? 0 : 1)
    }
  })

  it('are carried, slowly, and put down', () => {
    const world = worldOf({ team: team(at(2, 5)), guards: [sentry(4, 5, 0)] })
    world.fell(world.guards[0]!, 'stunned')
    world.order('infiltrator', { do: 'carry', target: { guard: 0 } })
    run(world, 3)
    const [who] = world.specialists
    expect(who!.carrying).toBe(0)
    const from = who!.x
    world.walkTo('infiltrator', at(20, 5), true)
    run(world, 1)
    expect(who!.x - from).toBeCloseTo(1.6, 1)
    world.order('infiltrator', { do: 'drop' })
    run(world, 1)
    expect(world.guards[0]!.x).toBeLessThan(who!.x)
  })

  it('wake up after a while, even on a shoulder', () => {
    const world = worldOf({ team: team(at(2, 5)), guards: [sentry(4, 5, 0)] })
    world.fell(world.guards[0]!, 'stunned')
    world.order('infiltrator', { do: 'carry', target: { guard: 0 } })
    run(world, 85)
    expect(world.guards[0]!.condition).toBe('stunned')
    run(world, 6)
    expect(world.guards[0]!.condition).toBe('up')
    expect(world.specialists[0]!.carrying).toBeNull()
  })

  it('are woken by the guard who finds them', () => {
    const world = worldOf({ team: team(at(1, 22)), guards: [sentry(5, 5, 0), sentry(9, 5, 0)] })
    world.fell(world.guards[1]!, 'stunned')
    run(world, 10)
    expect(world.guards[1]!.condition).toBe('up')
  })
})

describe('alarms', () => {
  const plan = {
    team: team(at(24, 23), at(25, 23)),
    alarms: [at(5, 12)],
    reinforcements: { entry: at(28, 2), count: 3 },
    guards: [sentry(5, 5, 0), sentry(9, 5, 0)],
  }

  it('are rung by a guard who finds a body, and call reinforcements who leave in the end', () => {
    const world = worldOf(plan)
    world.fell(world.guards[1]!, 'dead')
    run(world, 10, () => world.alarms > 0)
    expect(world.alarms).toBe(1)
    expect(world.guards).toHaveLength(5)
    expect(world.sealed).toBe(true)
    run(world, 120, () => world.guards.length === 2)
    expect(world.guards).toHaveLength(2)
    expect(world.sealed).toBe(false)
  })

  it('stay silent when the guard falls on the way', () => {
    const world = worldOf(plan)
    world.fell(world.guards[1]!, 'dead')
    run(world, 5, () => world.guards[0]!.errand !== null)
    world.fell(world.guards[0]!, 'dead')
    run(world, 10)
    expect(world.alarms).toBe(0)
  })
})

describe('health', () => {
  it('sends a specialist down under fire, and a teammate can revive them', () => {
    const world = worldOf({ team: team(at(9, 5), at(9, 20)), guards: [sentry(5, 5, 0)] })
    const [hit] = world.specialists
    run(world, 6, () => hit!.condition === 'down')
    expect(hit!.condition).toBe('down')
    world.fell(world.guards[0]!, 'dead')
    expect(world.order('spy', { do: 'revive', target: { teammate: 'infiltrator' } })).toBe(true)
    run(world, 14, () => hit!.condition === 'up')
    expect(hit).toMatchObject({ condition: 'up', health: 50 })
  })

  it('loses the mission when nobody comes within a minute', () => {
    const world = worldOf({ team: team(at(9, 5)) })
    world.hurt(world.specialists[0]!, 100)
    run(world, 59)
    expect(world.outcome).toBe('playing')
    run(world, 2)
    expect(world.outcome).toBe('lost')
  })

  it('loses at once when the whole team is down', () => {
    const world = worldOf({})
    for (const who of world.specialists) world.hurt(who, 100)
    world.step(TICK_SECONDS)
    expect(world.outcome).toBe('lost')
  })
})

describe('what the team knows', () => {
  it('follows a guard out of sight for a while, then keeps only their last known position', () => {
    const wall = { from: [0, 12], to: [30, 12] }
    const world = worldOf({ levels: [{ walls: [wall] }], team: team(at(3, 8), at(4, 8)), guards: [sentry(9, 5, 0), sentry(9, 20, 0)] })
    expect(world.sightings.get(0)).toMatchObject({ visible: true, x: 9, y: 5 })
    expect(world.sightings.has(1)).toBe(false)
    Object.assign(world.guards[0]!, { x: 9, y: 18 })
    run(world, FOLLOW_SECONDS - 0.5)
    expect(world.sightings.get(0)).toMatchObject({ visible: true, x: 9, y: 18 })
    run(world, 1)
    Object.assign(world.guards[0]!, { x: 12, y: 18 })
    run(world, MEMORY_SECONDS - 1)
    expect(world.sightings.get(0)).toMatchObject({ visible: false, x: 9, y: 18 })
    run(world, 1)
    expect(world.sightings.has(0)).toBe(false)
  })

  it('discovers a guard only within reach, then keeps them in sight at any distance while nothing hides them', () => {
    const world = worldOf({ team: team(at(3, 8), at(3, 8)), guards: [sentry(3 + TEAM_SIGHT + 2, 8, 0)] })
    run(world, 1)
    expect(world.sightings.has(0)).toBe(false)
    Object.assign(world.guards[0]!, { x: 3 + TEAM_SIGHT - 1 })
    run(world, 1)
    Object.assign(world.guards[0]!, { x: 3 + TEAM_SIGHT + 2 })
    run(world, FOLLOW_SECONDS + MEMORY_SECONDS + 1)
    expect(world.sightings.get(0)).toMatchObject({ visible: true, x: 3 + TEAM_SIGHT + 2 })
  })

  it('still sees a guard whose shoulder sticks out from behind a wall', () => {
    const behind = (y: number) => {
      const wall = { from: [6, 2], to: [6, 8] }
      const world = worldOf({ levels: [{ walls: [wall] }], team: team(at(3, 8), at(3, 8)), guards: [sentry(9, y, 0)] })
      return world.sightings.get(0)?.visible ?? false
    }
    expect(behind(7.8)).toBe(true)
    expect(behind(7)).toBe(false)
  })

  it('never forgets where a body lies', () => {
    const wall = { from: [0, 12], to: [30, 12] }
    const world = worldOf({ levels: [{ walls: [wall] }], team: team(at(3, 8), at(4, 8)), guards: [sentry(9, 5, 0)] })
    Object.assign(world.guards[0]!, { condition: 'dead', x: 9, y: 18 })
    run(world, FOLLOW_SECONDS + MEMORY_SECONDS + 1)
    expect(world.sightings.get(0)).toMatchObject({ visible: false, x: 9, y: 18 })
  })

  it('seals the extraction while a guard searches', () => {
    const world = worldOf({ team: team(at(27.5, 21.5), at(28.5, 22.5)), guards: [sentry(5, 5, 180)] })
    world.guards[0]!.state = 'search'
    world.guards[0]!.timer = 3
    run(world, 1)
    expect(world.outcome).toBe('playing')
    run(world, 5)
    expect(world.outcome).toBe('won')
  })
})

describe('a round', () => {
  it('is the same again from the same seed', () => {
    const play = () => {
      const world = worldOf({
        team: team(at(9, 9)),
        guards: [sentry(5, 5, 45)],
        alarms: [at(5, 12)],
        reinforcements: { entry: at(28, 2), count: 3 },
      })
      run(world, 40)
      return JSON.stringify([world.guards, world.specialists])
    }
    expect(play()).toBe(play())
  })
})

describe('steps beside a guard', () => {
  const pass = (more: { crawling?: boolean; uniform?: boolean; y?: number; walls?: object[] } = {}) => {
    const { crawling, uniform, y = 11.5, walls = [] } = more
    const world = worldOf({ team: [{ specialist: 'spy', start: at(6, y) }, { specialist: 'sapper', start: at(1, 23) }], guards: [sentry(10, 10, 0)], levels: [{ walls }] }) // biome-ignore format: a plan
    if (crawling) world.order('spy', { do: 'crawl' })
    if (uniform) world.specialists[0]!.uniform = 'guard'
    world.walkTo('spy', at(10, y))
    run(world, 4, () => world.guards[0]!.state !== 'calm')
    return world.guards[0]!.state
  }

  it('catch their attention from behind', () => expect(pass()).toBe('suspicion'))
  it('are not heard when crawling, in uniform or a little further', () => {
    expect(pass({ crawling: true })).toBe('calm')
    expect(pass({ uniform: true })).toBe('calm')
    expect(pass({ y: 13 })).toBe('calm')
  })
  const beside = (crawling: boolean, y = 10.4) => {
    const world = worldOf({ team: [{ specialist: 'spy', start: at(9.2, y) }, { specialist: 'sapper', start: at(1, 23) }], guards: [sentry(10, 10, 0)] }) // biome-ignore format: a plan
    if (crawling) world.order('spy', { do: 'crawl' })
    world.walkTo('spy', at(9.7, y))
    run(world, 0.1)
    return world
  }
  it('give away someone within a metre before the guard even turns', () => expect(beside(false).guards[0]!.detection).toBeGreaterThan(0))
  it('do not give away someone crawling, unless they brush past the guard', () => {
    const brushing = beside(true, 10.2)
    run(brushing, 2)
    expect(brushing.guards[0]!.state).not.toBe('calm')
    const world = beside(true, 10.7)
    run(world, 2)
    expect(world.guards[0]!).toMatchObject({ detection: 0, state: 'calm' })
  })
  it('are not heard through a wall', () => expect(pass({ walls: [{ from: [2, 10.8], to: [14, 10.8] }] })).toBe('calm'))
})
