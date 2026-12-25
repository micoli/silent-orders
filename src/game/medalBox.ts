import { MEDALS, type Medal } from '../shared/world/medals'

const keyOf = (mission: string) => `silent-orders/medals/${mission}`

// Null when the mission was never won on this device.
export const medalsWon = (mission: string): Medal[] | null => {
  try {
    const kept = JSON.parse(localStorage.getItem(keyOf(mission)) ?? 'null')
    return Array.isArray(kept) ? MEDALS.filter((medal) => kept.includes(medal)) : null
  } catch {
    return null
  }
}

// Adds to those of earlier rounds.
export const keepMedals = (mission: string, medals: Medal[]): void => {
  try {
    localStorage.setItem(keyOf(mission), JSON.stringify([...new Set([...(medalsWon(mission) ?? []), ...medals])]))
  } catch {
    // The debrief still shows them.
  }
}
