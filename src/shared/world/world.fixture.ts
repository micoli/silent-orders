import { missionOf } from '../mission/mission.fixture'
import { TICK_SECONDS } from './rules'
import { World } from './world'

export const run = (world: World, seconds: number, until: () => boolean = () => false): void => {
  for (let i = 0; i < seconds / TICK_SECONDS && !until(); i++) world.step(TICK_SECONDS)
}
export const at = (x: number, y: number, more = {}) => ({ level: 0, x, y, ...more })
export const sentry = (x: number, y: number, facing: number, kind = 'sentry') => ({ kind, patrol: [at(x, y, { facing })] })

const SIZE = { width: 30, height: 24 }

// A 30 by 24 open field, whose extraction is in the bottom right corner. Guards may notice the team from the start.
export const worldOf = (plan: Parameters<typeof missionOf>[0]) => {
  const world = new World(missionOf({ extraction: { level: 0, shape: { x: 27, y: 21, width: 2, height: 2 } }, ...plan }, SIZE))
  for (const who of world.specialists) who.waiting = false
  return world
}
