import { describe, expect, it } from 'vitest'
import { lighten } from '../net/lighten'
import { missionOf } from '../shared/mission/mission.fixture'
import { LOW_AIR, TICK_SECONDS } from '../shared/world/rules'
import { World } from '../shared/world/world'
import { at, sentry, worldOf } from '../shared/world/world.fixture'
import { ambienceOf } from './ambience'
import { EFFECTS_OF_2350, SOUNDS } from './catalog'
import { type Cue, Cues } from './cues'
import { groundAt } from './ground'
import { isMuffled } from './muffling'
import { RadioWatch } from './radio'

const AIRLESS = { era: '2350', faction: 'tharsis', airless: true }
const team = (...kinds: [string, number, number][]) => kinds.map(([specialist, x, y]) => ({ specialist, start: at(x, y) }))
const PAIR = team(['infiltrator', 2, 2], ['spy', 2, 20])
const room = (name: string, x: number, width = 6) => ({ name, shape: { x, y: 4, width, height: 8 } })
const post = { ...AIRLESS, levels: [{ rooms: [room('post', 8)] }], links: [{ kind: 'airlock', from: at(7, 7), to: at(9, 7) }] }

const nameOf = (cue: Cue) => (cue.kind === 'sound' ? cue.name : cue.kind === 'reply' ? `${cue.who}-${cue.situation}` : cue.kind)

const listener = (world: World) => {
  const cues = new Cues()
  cues.read(world)
  return (seconds: number): string[] => {
    const heard: Cue[] = []
    for (let i = 0; i < seconds / TICK_SECONDS; i++) {
      world.step(TICK_SECONDS)
      heard.push(...cues.read(world))
    }
    return heard.map(nameOf)
  }
}
const count = (heard: string[], name: string) => heard.filter((each) => each === name).length

describe('the low air warning', () => {
  it('sounds once each time the threshold is crossed', () => {
    const world = worldOf({ ...post, team: PAIR })
    const who = world.specialists[0]!
    who.supply = LOW_AIR * 60 + 0.5
    const listen = listener(world)
    expect(count(listen(3), 'air-low')).toBe(1)
    who.supply = 60
    expect(listen(1)).not.toContain('air-low')
    who.supply = LOW_AIR * 60 + 0.5
    expect(count(listen(3), 'air-low')).toBe(1)
  })

  it('sounds again with none left, without a blow at every step', () => {
    const world = worldOf({ ...post, team: PAIR })
    world.specialists[0]!.supply = 0.2
    const heard = listener(world)(6)
    expect(heard).not.toContain('hit')
    expect(count(heard, 'air-low')).toBeGreaterThan(1)
    expect(count(heard, 'air-low')).toBeLessThan(5)
    expect(count(heard, 'infiltrator-hurt')).toBe(1)
  })

  it('is not given where there is air everywhere', () => {
    const world = worldOf({ team: PAIR })
    world.specialists[0]!.supply = LOW_AIR * 60 + 0.5
    world.specialists[0]!.waiting = false
    expect(listener(world)(2)).not.toContain('air-low')
  })
})

describe('a radio call', () => {
  const plan = { ...AIRLESS, team: PAIR, guards: [sentry(10, 10, 0), sentry(20, 10, 0), sentry(29, 23, 0)] }
  // Puts someone right in front of the first guard.
  const show = (world: World) => {
    Object.assign(world.specialists[0]!, { x: 6, y: 10, waiting: false })
    world.guards[0]!.facing = Math.PI
  }
  const unseen = () => {
    const world = worldOf(plan)
    world.step(TICK_SECONDS)
    return world
  }

  const until = (world: World, watch: RadioWatch) => {
    for (let i = 0; i < 100; i++) {
      world.step(TICK_SECONDS)
      const calls = watch.read(world)
      if (calls.length) return calls
    }
    return []
  }

  it('is told from the state, with who heard it', () => {
    const world = unseen()
    const watch = new RadioWatch()
    watch.read(world)
    show(world)
    const [call] = until(world, watch)
    expect(call?.caller.id).toBe(0)
    expect(call?.heard.map(({ id }) => id)).toEqual([1])
  })

  it('is told the same to a guest', () => {
    const world = unseen()
    const guest = () => World.restore(missionOf({ extraction: { level: 0, shape: { x: 27, y: 21, width: 2, height: 2 } }, ...plan }, { width: 30, height: 24 }), lighten(world.save())) // biome-ignore format: a call
    const watch = new RadioWatch()
    watch.read(guest())
    show(world)
    let calls = 0
    for (let i = 0; i < 100; i++) {
      world.step(TICK_SECONDS)
      if (i % 3 === 0) calls += watch.read(guest()).length
    }
    expect(calls).toBe(1)
  })

  it('sounds as a crackle', () => {
    const world = unseen()
    const listen = listener(world)
    show(world)
    expect(count(listen(3), 'radio-call')).toBe(1)
  })

  it('is not heard from who has no suit', () => {
    const world = worldOf({ ...plan, airless: false })
    const listen = listener(world)
    show(world)
    expect(listen(3)).not.toContain('radio-call')
  })
})

describe('the sounds of 2350', () => {
  const use = (kind: string, ability: string, target: object, more: object = {}, x = 6) => {
    const world = worldOf({ ...post, team: team([kind, x, 7], ['spy', 2, 20]), ...more })
    const listen = listener(world)
    expect(world.order(kind as 'spy', { do: ability, target } as never)).toBe(true)
    return { world, listen }
  }

  it('are all in the catalogue', () => {
    for (const name of EFFECTS_OF_2350) expect(SOUNDS.has(name)).toBe(true)
  })

  it('has a railgun rather than a rifle', () => {
    const { listen } = use('marksman', 'railgun', { guard: 0 }, { guards: [sentry(6, 18, 90)] })
    const heard = listen(2)
    expect(heard).toContain('railgun')
    expect(heard).not.toContain('rifle')
  })

  it('has a pulse and a hologram', () => {
    expect(use('sapper', 'pulse', { at: at(6, 12) }).listen(1)).toContain('pulse')
    const world = worldOf({ ...post, team: team(['spy', 6, 7], ['infiltrator', 2, 20]) })
    const listen = listener(world)
    world.order('spy', { do: 'hologram', target: { at: at(6, 12) } })
    expect(count(listen(2), 'hologram')).toBe(1)
  })

  it('has a lock of the airlock, after the hacking', () => {
    const heard = use('technician', 'hack', { airlock: 0 }).listen(4)
    expect(heard).toContain('hack')
    expect(count(heard, 'airlock-lock')).toBe(1)
    expect(heard).not.toContain('cut')
  })

  it('has an airlock that cycles, once for each who goes through', () => {
    const world = worldOf({ ...post, team: PAIR })
    const listen = listener(world)
    world.walkTo('infiltrator', at(12, 7))
    expect(count(listen(10), 'airlock')).toBe(1)
  })

  it('has a refill', () => {
    const { world, listen } = use('infiltrator', 'refill', { station: 0 }, { airStations: [at(6.5, 7)] })
    world.specialists[0]!.supply = 10
    expect(listen(6)).toContain('refill')
  })

  it('has a breach, without a second explosion', () => {
    const panels = [{ level: 0, from: [10, 4], to: [12, 4] }]
    const world = worldOf({ ...post, team: PAIR, panels })
    const listen = listener(world)
    world.charges.push({ ...at(11, 4), panel: 0, left: 0.1 })
    const heard = listen(1)
    expect(count(heard, 'breach')).toBe(1)
    expect(heard).not.toContain('explosion')
  })

  it('strokes nothing in open space', () => {
    const levels = [{ surfaces: [{ kind: 'space', shape: { x: 0, y: 0, width: 30, height: 24 } }] }]
    const world = worldOf({ ...AIRLESS, team: team(['diver', 5, 5], ['spy', 2, 20]), levels })
    world.step(TICK_SECONDS)
    const listen = listener(world)
    world.walkTo('diver', at(12, 5))
    expect(listen(3)).not.toContain('swim')
  })
})

describe('what is muffled', () => {
  const mission = missionOf({ ...post, levels: [{ rooms: [room('post', 8), room('lab', 20)] }] }, { width: 30, height: 24 })
  const place = (x: number) => ({ x, y: 7, z: 0 })

  it('comes from the vacuum, or through a hull', () => {
    expect(isMuffled(mission, place(2), place(10))).toBe(true)
    expect(isMuffled(mission, place(2), place(3))).toBe(true)
    expect(isMuffled(mission, place(22), place(10))).toBe(true)
    expect(isMuffled(mission, place(10), place(3))).toBe(true)
    expect(isMuffled(mission, place(10), place(12))).toBe(false)
  })

  it('is nothing in the other missions', () => {
    expect(isMuffled(missionOf({ levels: post.levels }), place(2), place(10))).toBe(false)
  })
})

it('has no birds nor wind in 2350', () => {
  const levels = [{ furniture: [{ model: 'tree' }] }] as never
  expect(ambienceOf({ era: '2350', ground: 'snow', light: 'day', levels })).toEqual({ calls: [], wind: false })
})

it('steps on regolith as on sand, and on a deck as on metal', () => {
  for (const [ground, sound] of [
    ['regolith', 'sand'],
    ['deck', 'metal'],
  ] as const) {
    expect(groundAt(missionOf({ ...AIRLESS, ground }), at(3, 3))).toBe(sound)
  }
})
