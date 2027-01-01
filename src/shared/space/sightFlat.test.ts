import { describe, expect, it } from 'vitest'
import { insideAny } from '../geometry/polygon'
import { lerp, meetingAt } from '../geometry/segment'
import { compile, type Mission } from '../mission/compile'
import { MISSIONS } from '../mission/missions'
import { canSee, type Eye } from './sight'

const EPSILON = 1e-6
const RAYS = 400

// canSee as it reads without its sorting and its flat arrays: every barrier, through meetingAt.
const plainly = ({ levels, slabs }: Mission, from: Eye, to: Eye): boolean => {
  const isFloored = slabs.some(({ z, polygons }) => (from.z - z) * (to.z - z) < 0 && insideAny(polygons, lerp(from, to, (z - from.z) / (to.z - from.z)))) // biome-ignore format: a condition
  if (isFloored) return false
  return levels.every(({ base, barriers }) =>
    barriers.every((barrier) => {
      const { top } = barrier
      const t = top ? meetingAt({ a: from, b: to }, barrier) : null
      if (t === null || t < EPSILON || t > 1 - EPSILON) return true
      const z = from.z + (to.z - from.z) * t
      return z < base || z > base + top
    }),
  )
}

const seeded = (seed: number) => {
  let state = seed
  return () => {
    state = (state * 48271) % 2147483647
    return state / 2147483647
  }
}

// Half of the eyes stand on the end of a barrier, where rounding matters most.
const eyeIn = (mission: Mission, random: () => number): Eye => {
  const level = mission.levels[Math.floor(random() * mission.levels.length)]!
  const z = level.base + 0.25 + random() * 1.5
  const barrier = level.barriers[Math.floor(random() * level.barriers.length)]
  if (barrier && random() < 0.5) return { x: barrier.a.x, y: barrier.a.y, z }
  return { x: random() * mission.width, y: random() * mission.height, z }
}

describe('canSee against every barrier', () => {
  it.each(MISSIONS.map((json) => [json.id, json] as const))('agrees in %s', (_, json) => {
    const mission = compile(json)
    const random = seeded(1)
    const rays = Array.from({ length: RAYS }, () => [eyeIn(mission, random), eyeIn(mission, random)] as const)
    expect(rays.filter(([from, to]) => canSee(mission, from, to) !== plainly(mission, from, to))).toEqual([])
  })
})
