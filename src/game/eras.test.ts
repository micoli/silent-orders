import { expect, it } from 'vitest'
import { inEra } from './eras'
import { modelOf } from './figure'

it('borrows the drawings of the 2020s for 2350', () => {
  for (const model of ['spy', 'jeep', 'crate']) expect(inEra(model, '2350')).toBe(inEra(model, '2020s'))
  for (const kind of ['spy', 'sentry', 'patroller', 'officer'] as const) expect(modelOf(kind, '2350')).toBe(modelOf(kind, '2020s'))
})
