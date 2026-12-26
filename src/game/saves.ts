import type { SpecialistKind } from '../shared/mission/schema'
import { EMPTY_TREE, type SaveTree } from '../shared/world/saveTree'

const keyOf = (game: string) => `silent-orders/saves/${game}`

// A save holds its team, so each team a mission is played with has saves of its own.
export const gameOf = (mission: string, extra: SpecialistKind | null): string => (extra ? `${mission}+${extra}` : mission)

// Kept on this device. A full or forbidden storage only means no save.
export const keepTree = (game: string, tree: SaveTree): boolean => {
  try {
    localStorage.setItem(keyOf(game), JSON.stringify({ version: SAVE_VERSION, tree }))
    return true
  } catch {
    return false
  }
}

export const readTree = (game: string): SaveTree => {
  try {
    const kept = JSON.parse(localStorage.getItem(keyOf(game)) ?? 'null')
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

// To raise whenever the state of a world changes shape.
const SAVE_VERSION = 3
