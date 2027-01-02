import { describe, expect, it } from 'vitest'
import { collectProgress, progressCounts, readProgress, restoreProgress, writeProgress } from './progressFile'

const deviceWith = (kept: Record<string, string> = {}, room = Number.POSITIVE_INFINITY) => {
  const values = new Map(Object.entries(kept))
  const storage = {
    get length() {
      return values.size
    },
    key: (i: number) => [...values.keys()][i] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      const used = [...values].reduce((sum, [each, { length }]) => (each === key ? sum : sum + length), 0)
      if (used + value.length > room) throw new Error('QuotaExceededError')
      values.set(key, value)
    },
    removeItem: (key: string) => void values.delete(key),
    clear: () => values.clear(),
  } satisfies Storage
  return { storage, content: () => Object.fromEntries(values) }
}

const treeOf = (version: number, next = 1) => JSON.stringify({ version, tree: { saves: [], current: null, next } })

const PLAYED = {
  'silent-orders/name': 'Olga',
  'silent-orders/sound': '{"muted":true}',
  'silent-orders/text-size': '1.2',
  'silent-orders/specialist-names': '{"spy":"Natacha"}',
  'silent-orders/medals/mill': '["fast"]',
  'silent-orders/extra/mill': 'spy',
  'silent-orders/saves/mill+spy': treeOf(3),
}

describe('the progress file', () => {
  it('carries progress and settings to another device', async () => {
    const progress = readProgress(writeProgress(collectProgress(deviceWith(PLAYED).storage)))!
    const other = deviceWith()
    expect(await restoreProgress(other.storage, progress)).toBe(true)
    expect(other.content()).toEqual(PLAYED)
    expect(progressCounts(progress)).toEqual({ won: 1, saved: 1 })
  })

  it('leaves out the token and what belongs to the device', () => {
    const { storage } = deviceWith({
      'silent-orders/token': 'secret',
      'silent-orders/release-seen': 'tag',
      'silent-orders/verdicts': '{}',
      other: 'x',
    })
    expect(collectProgress(storage)).toEqual({})
  })

  it('never writes a key the game does not export', () => {
    expect(readProgress(writeProgress({ token: 'stolen', name: 'Olga' }))).toEqual({ name: 'Olga' })
  })

  it('refuses what is not a progress file', () => {
    for (const text of ['', '{broken', 'null', '{}', '{"game":"other","format":1,"kept":{"name":"x"}}', writeProgress({})])
      expect(readProgress(text)).toBeNull()
  })

  it('leaves out saves this version cannot load', () => {
    const progress = {
      name: 'Olga',
      'saves/old': treeOf(2),
      'saves/broken': '{"version":3,"tree":{"saves":[{}]}}',
      'saves/mill': treeOf(3),
    }
    expect(readProgress(writeProgress(progress))).toEqual({ name: 'Olga', 'saves/mill': treeOf(3) })
  })

  it('adds medals, replaces the saves of the same mission and keeps the rest', async () => {
    const { storage, content } = deviceWith({
      'silent-orders/medals/mill': '["ghost"]',
      'silent-orders/medals/dam': '[]',
      'silent-orders/saves/mill': treeOf(3, 1),
    })
    await restoreProgress(storage, { 'medals/mill': '["fast"]', 'saves/mill': treeOf(3, 9) })
    expect(content()).toEqual({
      'silent-orders/medals/mill': '["ghost","fast"]',
      'silent-orders/medals/dam': '[]',
      'silent-orders/saves/mill': treeOf(3, 9),
    })
  })

  it('changes nothing when the storage is full', async () => {
    const kept = { 'silent-orders/name': 'Olga' }
    const { storage, content } = deviceWith(kept, 40)
    expect(await restoreProgress(storage, { name: 'Tom', 'saves/mill': treeOf(3) })).toBe(false)
    expect(content()).toEqual(kept)
  })
})
