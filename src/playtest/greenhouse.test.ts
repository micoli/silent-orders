import { expect, it } from 'vitest'
import { compile } from '../shared/mission/compile'
import { missionById } from '../shared/mission/missions'
import { TICK_SECONDS } from '../shared/world/rules'
import { World } from '../shared/world/world'

// The simulated player plays no hologram, so the way it opens is shown here, by hand.
it('lets a hologram draw the sentry of the night greenhouse away from the front door long enough to slip in', () => {
  const world = new World(compile(missionById('night-greenhouse')!))
  const sentry = world.guards[0]!
  const [technician, spy] = ['technician', 'spy'].map((kind) => world.specialists.find((each) => each.kind === kind)!)
  const run = (seconds: number) => {
    for (let tick = 0; tick < seconds / TICK_SECONDS; tick++) world.step(TICK_SECONDS)
  }
  const post = { x: sentry.x, y: sentry.y }
  Object.assign(technician!, { x: 17, y: 21.5 })
  Object.assign(spy!, { x: 19, y: 30.5, crawling: true })

  expect(world.order('spy', { do: 'hologram', target: { at: { level: 0, x: 26, y: 28 } } })).toBe(true)
  run(4)
  expect(sentry.y - post.y).toBeGreaterThan(3)
  expect(world.order('technician', { do: 'walk', to: { level: 0, x: 19, y: 18.5 }, running: false })).toBe(true)
  run(6)

  expect(technician!.y).toBeLessThan(20)
  expect(world.alerts).toBe(0)
  run(30)
  expect(world.alerts).toBe(0)
  expect([sentry.x, sentry.y]).toEqual([expect.closeTo(post.x, 0), expect.closeTo(post.y, 0)])
})
