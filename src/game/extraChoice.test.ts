import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { planOf } from '../shared/mission/mission.fixture'
import { EMPTY_TREE } from '../shared/world/saveTree'
import { chosenExtra, keepExtra } from './extraChoice'
import { gameOf, keepTree, readTree } from './saves'

const kept = new Map<string, string>()

beforeEach(() => {
  kept.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
    removeItem: (key: string) => kept.delete(key),
  })
})
afterEach(() => void vi.unstubAllGlobals())

it('remembers who comes along, unless the mission already calls for them', () => {
  const json = planOf()
  expect(chosenExtra(json)).toBeNull()
  keepExtra(json.id, 'sapper')
  expect(chosenExtra(json)).toBe('sapper')
  keepExtra(json.id, 'spy')
  expect(chosenExtra(json)).toBeNull()
  keepExtra(json.id, null)
  expect(kept.size).toBe(0)
})

it('keeps the saves of each team apart', () => {
  keepTree(gameOf('test', 'sapper'), { ...EMPTY_TREE, next: 7 })
  expect(readTree(gameOf('test', 'sapper')).next).toBe(7)
  expect(readTree(gameOf('test', null))).toEqual(EMPTY_TREE)
  expect(gameOf('test', null)).toBe('test')
})
