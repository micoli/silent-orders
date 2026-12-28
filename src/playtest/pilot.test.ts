import { describe, expect, it } from 'vitest'
import { airlocksOf, compile, isInVacuum } from '../shared/mission/compile'
import json from '../shared/mission/drafts/deimos-yard.json'
import { missionSchema, type SpecialistKind } from '../shared/mission/schema'
import { inAirlock } from '../shared/world/body'
import { TICK_SECONDS, VACUUM } from '../shared/world/rules'
import { World } from '../shared/world/world'
import solution from './drafts/solutions/deimos-yard.json'
import walkthrough from './drafts/walkthroughs/deimos-yard.json'
import { type Click, replay } from './player'
import { rushThrough } from './rush'
import { type Walkthrough, walkthroughProblems } from './walkthrough'

const PLAY_MS = 30_000

const clicks = solution as Click[]
const walk = walkthrough as Walkthrough
const mission = () => compile(missionSchema.parse(json))

describe('the recorded game of the pilot', () => {
  it(
    'is won unseen, one order at a time',
    () => {
      const world = replay(mission(), clicks)

      expect(world.outcome).toBe('won')
      expect([world.alarms, world.alerts, world.killed]).toEqual([0, 0, 0])
      expect(world.time).toBeLessThanOrEqual(json.par)
    },
    PLAY_MS,
  )

  it(
    'goes across the quay without anyone ever running short of air',
    () => {
      const world = new World(mission())
      const lowest = new Map<SpecialistKind, number>()
      const crossed = new Set<SpecialistKind>()
      let outside = 0
      let next = 0
      for (let tick = 0; world.outcome === 'playing' && world.time < json.par; tick++) {
        while (clicks[next]?.tick === tick) {
          const { who, command } = clicks[next++]!
          world.order(who, command)
        }
        world.step(TICK_SECONDS)
        for (const who of world.specialists) {
          lowest.set(who.kind, Math.min(who.supply, lowest.get(who.kind) ?? who.supply))
          if (inAirlock(who)) crossed.add(who.kind)
          else if (isInVacuum(world.mission, who)) outside += TICK_SECONDS
        }
      }

      expect(world.outcome).toBe('won')
      expect(Math.min(...lowest.values())).toBeGreaterThanOrEqual(VACUUM.supply / 4)
      expect(airlocksOf(world.mission).length).toBeGreaterThan(0)
      expect([...crossed].sort()).toEqual(['infiltrator', 'sapper', 'technician'])
      expect(outside).toBeGreaterThan(30)
      const used = clicks.map(({ command }) => command.do)
      expect(used).toContain('hack')
      expect(used).toContain('refill')
    },
    PLAY_MS,
  )

  it(
    'is not won without looking at the guards',
    () => {
      expect(walkthroughProblems('2350', walk)).toEqual([])
      const world = rushThrough(mission(), walk)
      expect(world.outcome === 'won' && world.alerts === 0).toBe(false)
    },
    PLAY_MS,
  )
})
