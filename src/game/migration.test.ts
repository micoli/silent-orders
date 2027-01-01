import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Save, SaveTree } from '../shared/world/saveTree'
import { fakeIndexedDb } from './fakeIndexedDb'
import { openKeptGames } from './migration'
import { collectProgress, readProgress, restoreProgress, writeProgress } from './progressFile'
import { keepTree, readTree } from './saves'
import { inDatabase, leaveDatabase, onUnsaved, readKept } from './shelf'

const SAVE = 'silent-orders/saves/mill'
const REPLAY = 'silent-orders/replays/mill'

const save = (id: number, at: number, parent: number | null = null) =>
  ({ id, parent, at, played: at, named: true, state: { done: [] } }) as unknown as Save
const treeOf = (...saves: Save[]): SaveTree => ({ saves, current: saves.at(-1)!.id, next: saves.at(-1)!.id + 1 })
const stored = (tree: SaveTree) => JSON.stringify({ version: 3, tree })

const REPLAYED = JSON.stringify({ version: 1, mission: 'mill', extra: null, ticks: 1, entries: [] })

let device: Map<string, string>
let fake: ReturnType<typeof fakeIndexedDb>
let room: number

const storage = () => ({
  get length() {
    return device.size
  },
  key: (i: number) => [...device.keys()][i] ?? null,
  getItem: (key: string) => device.get(key) ?? null,
  setItem: (key: string, value: string) => {
    if (value.length > room) throw new Error('QuotaExceededError')
    device.set(key, value)
  },
  removeItem: (key: string) => void device.delete(key),
  clear: () => device.clear(),
})

const start = async () => {
  const onMigrating = vi.fn()
  await openKeptGames(onMigrating)
  return onMigrating
}

beforeEach(() => {
  device = new Map([
    ['silent-orders/name', 'Olga'],
    [SAVE, stored(treeOf(save(1, 10)))],
    [REPLAY, REPLAYED],
  ])
  room = Number.POSITIVE_INFINITY
  fake = fakeIndexedDb()
  vi.stubGlobal('localStorage', storage())
  vi.stubGlobal('indexedDB', fake.indexedDB)
})

afterEach(() => {
  leaveDatabase()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the move to the database', () => {
  it('moves saves and replays, and leaves the rest', async () => {
    const before = new Map(device)
    expect(await start()).toHaveBeenCalled()
    expect([...device.keys()]).toEqual(['silent-orders/name'])
    expect(fake.kept.get(SAVE)).toBe(before.get(SAVE))
    expect(readKept(REPLAY)).toBe(REPLAYED)
    expect(readTree('mill').saves).toHaveLength(1)
  })

  it('says nothing when there is nothing left to move', async () => {
    await start()
    leaveDatabase()
    expect(await start()).not.toHaveBeenCalled()
    expect(readTree('mill').saves).toHaveLength(1)
  })

  it.each([
    ['the database cannot be opened', () => void (fake.faults.open = 'error')],
    ['the database is blocked', () => void (fake.faults.open = 'blocked')],
    ['the write is aborted', () => void (fake.faults.write = true)],
    ['what is read back differs', () => void (fake.faults.garble = true)],
    ['there is no database', () => void vi.stubGlobal('indexedDB', undefined)],
  ])('keeps localStorage and goes on with it when %s', async (_, fail) => {
    const before = new Map(device)
    fail()
    await start()
    expect(inDatabase()).toBe(false)
    expect(device).toEqual(before)
    expect(keepTree('mill', treeOf(save(1, 10), save(2, 20)))).toBe(true)
    expect(readTree('mill').saves).toHaveLength(2)
    expect(device.get(SAVE)).toContain('"at":20')
  })

  it('does not wait for ever on a database that does not answer', async () => {
    vi.useFakeTimers()
    fake.faults.open = 'silent'
    const started = start()
    await vi.advanceTimersByTimeAsync(15_000)
    await started
    expect(inDatabase()).toBe(false)
    expect(device.has(SAVE)).toBe(true)
  })

  it('can run again after an interruption', async () => {
    fake.kept.set(SAVE, device.get(SAVE)!)
    await start()
    expect(device.has(SAVE)).toBe(false)
    expect(readTree('mill').saves).toHaveLength(1)
  })

  it('does not replace a newer save by an older one, and loses neither', async () => {
    fake.kept.set(SAVE, stored(treeOf(save(1, 10), save(2, 30, 1))))
    device.set(SAVE, stored(treeOf(save(1, 10), save(2, 20, 1))))
    await start()
    const { saves, current, next } = readTree('mill')
    expect(saves.map(({ id, at, parent }) => [id, at, parent])).toEqual([
      [1, 10, null],
      [2, 30, 1],
      [3, 20, 1],
    ])
    expect([current, next]).toEqual([2, 4])
    expect(device.has(SAVE)).toBe(false)
  })
})

describe('once in the database', () => {
  it('writes there, and no longer in localStorage', async () => {
    await start()
    expect(keepTree('mill', treeOf(save(1, 10), save(2, 20)))).toBe(true)
    expect(readTree('mill').saves).toHaveLength(2)
    await vi.waitFor(() => expect(fake.kept.get(SAVE)).toContain('"at":20'))
    expect(device.has(SAVE)).toBe(false)
  })

  it('tells later that a save was not written', async () => {
    await start()
    const unsaved = vi.fn()
    const unwatch = onUnsaved(unsaved)
    fake.faults.write = true
    keepTree('mill', treeOf(save(1, 10), save(2, 20)))
    await vi.waitFor(() => expect(unsaved).toHaveBeenCalledOnce())
    unwatch()
  })

  it('exports what the database holds, and imports it back', async () => {
    await start()
    const file = writeProgress(collectProgress(localStorage))
    const progress = readProgress(file)!
    expect(Object.keys(progress).sort()).toEqual(['name', 'replays/mill', 'saves/mill'])
    fake.kept.clear()
    device.clear()
    leaveDatabase()
    await start()
    expect(await restoreProgress(localStorage, progress)).toBe(true)
    expect(writeProgress(collectProgress(localStorage))).toContain('saves/mill')
    expect(fake.kept.get(REPLAY)).toBe(REPLAYED)
    expect(device.get('silent-orders/name')).toBe('Olga')
    expect(device.has(SAVE)).toBe(false)
  })

  it.each([
    ['the database', () => void (fake.faults.write = true)],
    ['localStorage', () => void (room = 4)],
  ])('imports nothing when %s refuses', async (_, fail) => {
    await start()
    const before = new Map(fake.kept)
    fail()
    expect(await restoreProgress(localStorage, { name: 'Tomas', 'saves/mill': stored(treeOf(save(1, 99))) })).toBe(false)
    expect(fake.kept).toEqual(before)
    expect(device.get('silent-orders/name')).toBe('Olga')
  })
})
