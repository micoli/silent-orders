import { EMPTY_TREE, type SaveTree } from '../shared/world/saveTree'

const keyOf = (mission: string) => `silent-orders/saves/${mission}`

// Kept on this device. A full or forbidden storage only means no save.
export const keepTree = (mission: string, tree: SaveTree): boolean => {
  try {
    localStorage.setItem(keyOf(mission), JSON.stringify({ version: SAVE_VERSION, tree }))
    return true
  } catch {
    return false
  }
}

export const readTree = (mission: string): SaveTree => {
  try {
    const kept = JSON.parse(localStorage.getItem(keyOf(mission)) ?? 'null')
    return kept?.version === SAVE_VERSION ? kept.tree : EMPTY_TREE
  } catch {
    return EMPTY_TREE
  }
}

// To raise whenever the state of a world changes shape.
const SAVE_VERSION = 3
