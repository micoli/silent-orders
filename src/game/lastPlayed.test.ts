import { afterEach, describe, expect, it, vi } from 'vitest'
import { keepLastPlayed, lastPlayed } from './lastPlayed'

describe('last played mission', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('is the one played last', () => {
    const kept = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    })
    expect(lastPlayed()).toBeNull()
    keepLastPlayed('mill')
    keepLastPlayed('bridge')
    expect(lastPlayed()).toBe('bridge')
  })
})
