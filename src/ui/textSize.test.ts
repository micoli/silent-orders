import { expect, it } from 'vitest'
import { nextTextSize, readTextSize, TEXT_SIZES } from './textSize'

it('falls back on the usual size when what was kept is unknown', () => {
  expect(readTextSize('1.4')).toBe(1.4)
  for (const kept of [null, '', 'large', '40']) expect(readTextSize(kept)).toBe(1)
})

it('stops at the smallest and at the largest', () => {
  expect(nextTextSize(1, 1)).toBe(1.2)
  expect(nextTextSize(TEXT_SIZES[0]!, -1)).toBeUndefined()
  expect(nextTextSize(TEXT_SIZES.at(-1)!, 1)).toBeUndefined()
})
