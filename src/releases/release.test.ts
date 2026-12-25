import { expect, test } from 'vitest'
import { isNewer, operationOf } from './release'

test('a release is newer by its date, then by its rank of the day', () => {
  expect(isNewer('2026.12.25.02-amber-fox', '2026.12.25.01-wild-wolf')).toBe(true)
  expect(isNewer('2027.01.01.01-amber-fox', '2026.12.31.09-wild-wolf')).toBe(true)
  expect(isNewer('2026.12.25.01-amber-fox', '2026.12.25.01-amber-fox')).toBe(false)
  expect(isNewer('2026.12.25.01-amber-fox', 'dev')).toBe(false)
})

test('an operation is named after its tag', () => {
  expect(operationOf('2026.12.25.01-silent-falcon')).toBe('Silent Falcon')
  expect(operationOf('dev')).toBe('Dev')
})
