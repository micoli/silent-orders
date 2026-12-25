import type { WorldState } from '../shared/world/world'

export type Slot = 'quick' | 'auto'

const keyOf = (mission: string, slot: Slot) => `silent-orders/${slot}/${mission}`

// Kept on this device. A full or forbidden storage only means no save.
export const keepSave = (mission: string, slot: Slot, state: WorldState): boolean => {
  try {
    localStorage.setItem(keyOf(mission, slot), JSON.stringify({ version: SAVE_VERSION, state }))
    return true
  } catch {
    return false
  }
}

export const readSave = (mission: string, slot: Slot): WorldState | null => {
  try {
    const kept = JSON.parse(localStorage.getItem(keyOf(mission, slot)) ?? 'null')
    return kept?.version === SAVE_VERSION ? kept.state : null
  } catch {
    return null
  }
}

export const dropSave = (mission: string, slot: Slot): void => {
  try {
    localStorage.removeItem(keyOf(mission, slot))
  } catch {
    // Nothing was kept either.
  }
}

// To raise whenever the state of a world changes shape.
const SAVE_VERSION = 1
