import type { SpecialistKind } from '../shared/mission/schema'
import { EMPTY_TREE, type Save, type SaveTree } from '../shared/world/saveTree'
import { keepKept, keptKeys, readKept, reportUnsaved } from './shelf'

const PREFIX = 'silent-orders/saves/'

const keyOf = (game: string) => `${PREFIX}${game}`

// A save holds its team, so each team a mission is played with has saves of its own.
export const gameOf = (mission: string, extra: SpecialistKind | null): string => (extra ? `${mission}+${extra}` : mission)

const write = (key: string, tree: SaveTree, onRefused?: () => void): boolean =>
  keepKept(key, JSON.stringify({ version: SAVE_VERSION, tree }), onRefused)

// As a progress file holds it, for `restoreProgress` to put back.
export const treeEntry = (game: string, tree: SaveTree) => ({
  [`saves/${game}`]: JSON.stringify({ version: SAVE_VERSION, tree }),
})

// Without what was done to reach each save, which weighs the most: only the one played from keeps it.
const lighten = (tree: SaveTree): SaveTree => ({
  ...tree,
  saves: tree.saves.map((save) => {
    if (save.id === tree.current) return save
    const { journal: _, ...light } = save
    return light
  }),
})

const lightenAll = (): void => {
  for (const key of keptKeys().filter((key) => key.startsWith(PREFIX))) {
    const tree = readTree(key.slice(PREFIX.length))
    if (tree.saves.length) write(key, lighten(tree))
  }
}

// Kept on this device. A full or forbidden storage only means no save.
export const keepTree = (game: string, tree: SaveTree): boolean => {
  const key = keyOf(game)
  const lightly = () => {
    lightenAll()
    return write(key, lighten(tree), reportUnsaved)
  }
  return write(key, tree, lightly) || lightly()
}

export const readTree = (game: string): SaveTree => {
  try {
    const kept = JSON.parse(readKept(keyOf(game)) ?? 'null')
    return kept?.version === SAVE_VERSION ? kept.tree : EMPTY_TREE
  } catch {
    return EMPTY_TREE
  }
}

const isTree = (tree: SaveTree): boolean =>
  Number.isInteger(tree.next) &&
  tree.saves.every(({ id, state }) => Number.isInteger(id) && Array.isArray(state.done)) &&
  (tree.current === null || tree.saves.some(({ id }) => id === tree.current))

// Whether a stored value holds saves this version can load.
export const isKeptTree = (value: string): boolean => {
  try {
    const { version, tree } = JSON.parse(value)
    return version === SAVE_VERSION && isTree(tree)
  } catch {
    return false
  }
}

const treeIn = (value: string): SaveTree | null => (isKeptTree(value) ? JSON.parse(value).tree : null)

const newest = ({ saves }: SaveTree): number => Math.max(0, ...saves.map(({ at }) => at))

const markOf = ({ at, played }: Save) => `${at}/${played}`

// The tree last saved in leads, and takes in the saves only the other one has.
export const mergeKeptTrees = (kept: string, found: string): string => {
  const [before, after] = [treeIn(kept), treeIn(found)]
  if (!after || kept === found) return kept
  if (!before) return found
  const [base, other] = newest(after) > newest(before) ? [after, before] : [before, after]
  const ids = new Map(base.saves.map((save) => [markOf(save), save.id]))
  const missing = other.saves.filter((save) => !ids.has(markOf(save)))
  missing.forEach((save, i) => ids.set(markOf(save), base.next + i))
  const idOf = (id: number | null) => {
    const save = other.saves.find((save) => save.id === id)
    return save ? ids.get(markOf(save))! : null
  }
  const added = missing.map((save) => ({ ...save, id: ids.get(markOf(save))!, parent: idOf(save.parent) }))
  const tree = { ...base, saves: [...base.saves, ...added], next: base.next + added.length }
  return JSON.stringify({ version: SAVE_VERSION, tree })
}

// To raise whenever the state of a world changes shape.
const SAVE_VERSION = 3
