import { describe, expect, it } from 'vitest'
import { compile, fits } from '../mission/compile'
import { TRAINING_YARD } from '../mission/missions'
import { canSee } from './sight'
import { visibleStretches } from './stretches'

const yard = compile(TRAINING_YARD)
const RANGE = 12

// A fixed sequence, so that a failure can be replayed.
const sequence = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

describe('visibleStretches', () => {
  it.each([
    ['standing', 1.2],
    ['crawling', 0.25],
  ])('agrees with canSee everywhere for someone %s', (_, chest) => {
    const random = sequence(7)
    let checked = 0
    let visible = 0
    while (checked < 6000) {
      const from = Math.floor(random() * 2)
      const level = Math.floor(random() * 2)
      const at = { x: random() * yard.width, y: random() * yard.height }
      if (!fits(yard.levels[from]!, at)) continue
      const eye = { ...at, z: from * 3 + 1.5 }
      const angle = random() * Math.PI * 2
      const reach = random() * RANGE
      const target = { x: at.x + Math.cos(angle) * reach, y: at.y + Math.sin(angle) * reach }
      if (!fits(yard.levels[level]!, target)) continue
      const stretches = visibleStretches(yard, eye, angle, level, chest, RANGE)
      if (stretches.some((ends) => ends.some((end) => Math.abs(end - reach) < 0.01))) continue
      const shown = stretches.some(([start, end]) => reach > start && reach < end)
      expect(shown, JSON.stringify({ eye, target, level })).toBe(canSee(yard, eye, { ...target, z: level * 3 + chest }))
      checked++
      if (shown) visible++
    }
    expect(visible).toBeGreaterThan(600)
  })
})
