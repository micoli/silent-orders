import { afterEach, expect, it, vi } from 'vitest'
import type { Save, SaveTree } from '../shared/world/saveTree'
import { keepTree, readTree } from './saves'

const stubStorage = (quota: number) => {
  const kept = new Map<string, string>()
  const used = (but: string) => [...kept].reduce((sum, [key, value]) => sum + (key === but ? 0 : value.length), 0)
  vi.stubGlobal('localStorage', {
    get length() {
      return kept.size
    },
    key: (i: number) => [...kept.keys()][i] ?? null,
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (used(key) + value.length > quota) throw new Error('QuotaExceededError')
      kept.set(key, value)
    },
  })
}
afterEach(() => void vi.unstubAllGlobals())

const save = (id: number) => ({ id, journal: [{ tick: 0, deed: 'x'.repeat(1000) }] }) as unknown as Save
const treeOf = (...ids: number[]): SaveTree => ({ saves: ids.map(save), current: ids.at(-1)!, next: ids.length + 1 })
const journals = (game: string) => readTree(game).saves.map(({ journal }) => !!journal)

it('drops the history of older saves, of every mission, when the storage is full', () => {
  stubStorage(3600)
  expect(keepTree('other', treeOf(1, 2))).toBe(true)
  expect(keepTree('long', treeOf(1, 2, 3))).toBe(true)
  expect(journals('long')).toEqual([false, false, true])
  expect(journals('other')).toEqual([false, true])
})

it('gives up when even the lightest tree does not fit', () => {
  stubStorage(500)
  expect(keepTree('long', treeOf(1))).toBe(false)
})
