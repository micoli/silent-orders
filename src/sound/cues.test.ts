import { describe, expect, it } from 'vitest'
import { TICK_SECONDS } from '../shared/world/rules'
import type { World } from '../shared/world/world'
import { at, run, sentry, worldOf } from '../shared/world/world.fixture'
import { type Cue, Cues } from './cues'

const nameOf = (cue: Cue) => {
  if (cue.kind === 'sound') return cue.name
  if (cue.kind === 'cry') return 'cry'
  return cue.kind === 'reply' ? `${cue.who}-${cue.situation}` : `guard-${cue.situation}`
}

// All that is heard while time goes by.
const listen = (world: World, seconds: number): string[] => {
  const cues = new Cues()
  const heard: Cue[] = cues.read(world)
  for (let i = 0; i < seconds / TICK_SECONDS; i++) {
    world.step(TICK_SECONDS)
    heard.push(...cues.read(world))
  }
  return heard.map(nameOf)
}
const team = (...kinds: [string, number, number][]) => kinds.map(([specialist, x, y]) => ({ specialist, start: at(x, y) }))
const PAIR = team(['infiltrator', 5, 5], ['spy', 5, 20])

describe('what is heard of the specialists', () => {
  it('has steps that depend on the ground and on how they move', () => {
    const world = worldOf({ team: PAIR, ground: 'snow' })
    world.order('infiltrator', { do: 'walk', to: at(9, 5), running: false })
    const walked = listen(world, 3)
    expect(new Set(walked)).toEqual(new Set(['step-snow']))
    expect(walked).toHaveLength(5)

    world.toggleCrawl('infiltrator')
    world.order('infiltrator', { do: 'walk', to: at(5, 5), running: false })
    expect(new Set(listen(world, 3))).toEqual(new Set(['crawl-soft']))
  })

  it('has a blow, then a body that falls and is lifted', () => {
    const world = worldOf({ team: team(['infiltrator', 10, 9.5], ['spy', 5, 20]), guards: [sentry(10, 10, 90)] })
    const id = world.guards[0]!.id
    world.order('infiltrator', { do: 'stun', target: { guard: id } })
    expect(listen(world, 0.2)).toEqual(expect.arrayContaining(['stun', 'fall']))
    world.order('infiltrator', { do: 'carry', target: { guard: id } })
    expect(listen(world, 0.2)).toContain('lift')
  })
})

describe('what is heard of the guards', () => {
  it('has a cry every eight seconds from who is tied', () => {
    const world = worldOf({ team: PAIR, guards: [sentry(25, 5, 0)] })
    const [guard] = world.guards
    world.fell(guard!, 'stunned')
    Object.assign(guard!, { tied: true, wakesIn: 1 })
    expect(listen(world, 12).filter((name) => name === 'cry')).toHaveLength(2)
  })

  const patrol = (x: number) => ({ kind: 'patroller', patrol: [at(x, 5), at(x, 12)] })
  const walls = [{ from: [8, 0], to: [8, 24] }]

  it('comes through a wall when a specialist is close', () => {
    const near = worldOf({ team: PAIR, guards: [patrol(10)], levels: [{ walls }] })
    expect(near.sightings.size).toBe(0)
    expect(listen(near, 2)).toContain('step-grass')
    const far = worldOf({ team: PAIR, guards: [patrol(20)], levels: [{ walls }] })
    expect(listen(far, 2)).toEqual([])
  })

  it('has a cry, then a shot, when they see someone', () => {
    const world = worldOf({ team: PAIR, guards: [sentry(9, 5, 180)] })
    const heard = listen(world, 3)
    expect(heard).toEqual(expect.arrayContaining(['guard-shout', 'rifle', 'hit', 'infiltrator-hurt']))
    expect(heard).not.toContain('pistol')
  })
})

describe('events', () => {
  it('are heard once, even when only some states of the world are received', () => {
    const world = worldOf({ team: team(['sapper', 5, 5], ['spy', 5, 20]) })
    world.order('sapper', { do: 'grenade', target: { at: at(12, 5) } })
    const cues = new Cues()
    cues.read(world)
    const heard: string[] = []
    for (let i = 0; i < 20; i++) {
      run(world, 3 * TICK_SECONDS)
      heard.push(...cues.read(world).map(nameOf), ...cues.read(world).map(nameOf))
    }
    expect(heard.filter((name) => name === 'throw')).toHaveLength(1)
    expect(heard.filter((name) => name === 'explosion')).toHaveLength(1)
  })

  it('are not invented when a save is loaded', () => {
    const world = worldOf({ team: PAIR, guards: [sentry(9, 5, 180)] })
    const cues = new Cues()
    const saved = world.save()
    run(world, 3)
    cues.read(world)
    world.adopt(saved)
    expect(cues.read(world)).toEqual([])
  })

  it('never change the world', () => {
    const plan = { team: PAIR, guards: [sentry(9, 5, 180)] }
    const [heard, unheard] = [worldOf(plan), worldOf(plan)]
    listen(heard, 5)
    run(unheard, 5)
    expect(heard.save()).toEqual(unheard.save())
  })
})

it('has no steps from who rides or flies, and a beep from a machine that recognises someone', () => {
  const stops = (y: number) => [at(6, y), at(20, y)]
  const riding = worldOf({
    team: team(['infiltrator', 1, 1], ['spy', 1, 23]),
    era: '2020s',
    drones: [{ patrol: stops(8) }],
    vehicles: [{ model: 'jeep', patrol: stops(12), crew: [{}, {}] }],
  })
  for (const who of riding.specialists) who.waiting = true
  expect(listen(riding, 3)).toEqual([])
  const watched = worldOf({ team: PAIR, cameras: [{ ...at(8, 5), facing: 180, sweep: 0 }] })
  expect(listen(watched, 2)).toContain('beep')
})

describe('what is heard of the marksman, the technician and the diver', () => {
  it('has a rifle shot', () => {
    const world = worldOf({ team: team(['marksman', 5, 5], ['spy', 5, 20]), guards: [sentry(20, 5, 0)] })
    world.order('marksman', { do: 'snipe', target: { guard: 0 } })
    const heard = listen(world, 2)
    expect(heard).toContain('rifle')
    expect(heard).not.toContain('pistol')
  })

  it('has a tool, then a click, for an alarm that is disabled', () => {
    const world = worldOf({ team: team(['technician', 5, 5], ['spy', 5, 20]), alarms: [at(6, 5)] })
    world.order('technician', { do: 'disable', target: { alarm: 0 } })
    const heard = listen(world, 4)
    expect(heard).toContain('cut')
    expect(heard.filter((name) => name === 'unlock')).toHaveLength(1)
  })

  it('has strokes in the water, and a splash for a guard who is drowned', () => {
    const levels = [{ surfaces: [{ kind: 'water', shape: { x: 6, y: 0, width: 8, height: 24 } }] }]
    const world = worldOf({ team: team(['diver', 8, 5], ['spy', 2, 20]), guards: [sentry(14.8, 5, 0)], levels })
    world.order('diver', { do: 'drown', target: { guard: 0 } })
    expect(listen(world, 5)).toEqual(expect.arrayContaining(['swim', 'splash']))
  })
})
