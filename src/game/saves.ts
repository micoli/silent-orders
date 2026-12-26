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

// To raise whenever the state of a world changes shape.
const SAVE_VERSION = 3
