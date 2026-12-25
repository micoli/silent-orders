import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { texts } from '../i18n/texts'
import { readNames, renameSpecialist, SPECIALIST_NAME_LENGTH, specialistNames } from './specialistNames'

const KEY = 'silent-orders/specialist-names'

describe('the names of the specialists', () => {
  const kept = new Map<string, string>()

  beforeEach(() => {
    kept.clear()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('keeps a given name, and only that one', () => {
    renameSpecialist('spy', '  Natacha ')
    expect(specialistNames()).toEqual({ ...texts.specialists, spy: 'Natacha' })
    expect(JSON.parse(kept.get(KEY)!)).toEqual({ spy: 'Natacha' })
  })

  it('gives the usual name back for an empty one', () => {
    renameSpecialist('spy', 'Natacha')
    renameSpecialist('spy', ' ')
    expect(specialistNames().spy).toBe(texts.specialists.spy)
    expect(kept.get(KEY)).toBe('{}')
  })

  it('ignores what it cannot read', () => {
    expect(readNames(null)).toEqual({})
    expect(readNames('null')).toEqual({})
    expect(readNames('{broken')).toEqual({})
    expect(readNames('{"spy":3,"diver":"","officer":"Hans","sapper":"Tom"}')).toEqual({ sapper: 'Tom' })
    expect(readNames(JSON.stringify({ spy: 'x'.repeat(50) })).spy).toHaveLength(SPECIALIST_NAME_LENGTH)
  })
})
