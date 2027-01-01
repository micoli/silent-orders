import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openDatabase, readAll } from './database'
import { fakeIndexedDb } from './fakeIndexedDb'
import { keepKept, leaveDatabase, useDatabase } from './shelf'
import { removeStored, storageUsage } from './storageUsage'

const SAVES = 'silent-orders/saves/mill'
const EXTRA = 'silent-orders/saves/mill+spy'
const REPLAY = 'silent-orders/replays/mill'

const localDevice = () => {
  const values = new Map<string, string>()
  return {
    get length() {
      return values.size
    },
    key: (i: number) => [...values.keys()][i] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
    clear: () => values.clear(),
  } satisfies Storage
}

const keepAll = () => {
  for (const key of [SAVES, EXTRA, REPLAY]) keepKept(key, 'é')
}

beforeEach(() => {
  vi.stubGlobal('localStorage', localDevice())
  vi.stubGlobal('indexedDB', fakeIndexedDb().indexedDB)
})

afterEach(() => {
  leaveDatabase()
  vi.unstubAllGlobals()
})

describe('the storage taken by each mission', () => {
  it('adds up every team, in bytes', () => {
    keepAll()
    expect(storageUsage()).toEqual([{ mission: 'mill', saves: SAVES.length + EXTRA.length + 4, replays: REPLAY.length + 2 }])
  })

  it('removes the saves and leaves the replay', async () => {
    keepAll()
    expect(await removeStored('mill', 'saves')).toBe(true)
    expect(storageUsage()).toEqual([{ mission: 'mill', saves: 0, replays: REPLAY.length + 2 }])
  })

  it('removes from the database, even with a write still waiting', async () => {
    const database = await openDatabase()
    useDatabase(database, new Map())
    keepAll()
    expect(await removeStored('mill', 'replays')).toBe(true)
    expect([...(await readAll(database)).keys()].sort()).toEqual([SAVES, EXTRA])
  })
})
