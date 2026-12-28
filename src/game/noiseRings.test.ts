import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { missionOf } from '../shared/mission/mission.fixture'
import { at } from '../shared/world/world.fixture'
import { compartmentMask, DASHES, dashedRing, isUnheard, noiseRing, RingClip } from './noiseRings'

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

it('is kept inside the compartment its noise was made in', () => {
  const rooms = [
    { name: 'hall', shape: { x: 2, y: 2, width: 4, height: 4 } },
    { name: 'store', shape: { x: 8, y: 2, width: 4, height: 4 } },
  ]
  const { data, width } = compartmentMask(missionOf({ era: '2350', faction: 'tharsis', airless: true, levels: [{ rooms }] }))
  const read = (x: number, y: number) => data[Math.floor(y * 4) * width + Math.floor(x * 4)]
  expect(read(3, 3)).toBeGreaterThan(0)
  expect(read(9, 3)).toBeGreaterThan(0)
  expect(read(3, 3)).not.toBe(read(9, 3))
  expect(read(7, 3)).toBe(0)
})

it('clips the ring in its shader, but not that of a noise made in the vacuum', () => {
  const mission = missionOf({ era: '2350', faction: 'tharsis', airless: true, levels })
  const { material } = noiseRing()
  const clip = new RingClip(mission, [material])
  const { vertexShader, fragmentShader } = THREE.ShaderLib.basic
  const shader = { vertexShader, fragmentShader, uniforms: {} as Record<string, THREE.IUniform> }
  material.onBeforeCompile(shader as never, null as never)
  expect(shader.vertexShader).toContain('planAt = ')
  expect(shader.fragmentShader).toContain('discard')
  clip.keep(material, at(8, 5))
  expect(shader.uniforms.compartment!.value).toBeGreaterThan(0)
  clip.keep(material, at(3, 3))
  expect(shader.uniforms.compartment!.value).toBe(0)
  clip.dispose()
})
