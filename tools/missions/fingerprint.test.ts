import { expect, it } from 'vitest'
// @ts-expect-error a script without types
import { fingerprintOf, isHandEdited } from './fingerprint.mjs'

const mission = { id: 'bank', rank: 3, par: 120, width: 20, guards: [{ x: 1, y: 2 }] }
const built = fingerprintOf(mission)
const moved = { ...mission, guards: [{ x: 5, y: 2 }] }

it('ignores the order of keys, the rank and the par', () => {
  expect(fingerprintOf({ guards: [{ y: 2, x: 1 }], width: 20, id: 'bank', rank: 9, par: 300 })).toBe(built)
})

it('lets a mission left as built take a new definition', () => {
  expect(isHandEdited(mission, built, moved)).toBe(false)
})

it('protects a mission changed by hand', () => {
  expect(isHandEdited(moved, built, mission)).toBe(true)
})

it('lets a change by hand be overwritten once the definition has it', () => {
  expect(isHandEdited(moved, built, moved)).toBe(false)
})

it('protects a mission never recorded, unless the build leaves it as it is', () => {
  expect(isHandEdited(mission, undefined, moved)).toBe(true)
  expect(isHandEdited(mission, undefined, mission)).toBe(false)
})
