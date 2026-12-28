import { describe, expect, it } from 'vitest'
import { missionOf } from '../shared/mission/mission.fixture'
import { at } from '../shared/world/world.fixture'
import { DASHES, dashedRing, isUnheard, noiseRing } from './noiseRings'

const levels = [{ rooms: [{ name: 'hall', shape: { x: 6, y: 3, width: 6, height: 6 } }] }]

describe('the ring of a noise', () => {
  it('is dashed for a noise made in the vacuum only', () => {
    const airless = missionOf({ era: '2350', faction: 'tharsis', airless: true, levels })
    expect(isUnheard(airless, at(3, 3))).toBe(true)
    expect(isUnheard(airless, at(8, 5))).toBe(false)
    expect(isUnheard(missionOf({ levels }), at(3, 3))).toBe(false)
  })

  it('has gaps, at the same reach as the whole one', () => {
    const dashed = dashedRing()
    const angles = Array.from({ length: dashed.getAttribute('position').count }, (_, i) => {
      const [x, z] = [dashed.getAttribute('position').getX(i), dashed.getAttribute('position').getZ(i)]
      expect(Math.hypot(x, z)).toBeLessThanOrEqual(1.000001)
      return Math.atan2(-z, x)
    })
    const gap = (Math.PI * 1.5) / DASHES
    expect(angles.some((angle) => Math.abs(angle - gap) < 0.01)).toBe(false)
    expect(noiseRing().geometry.getAttribute('position').count).toBeGreaterThan(0)
  })
})
