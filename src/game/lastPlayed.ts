const KEY = 'silent-orders/last-mission'

export const lastPlayed = (): string | null => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export const keepLastPlayed = (mission: string): void => {
  try {
    localStorage.setItem(KEY, mission)
  } catch {
    // Only a full or forbidden storage: the title offers another mission.
  }
}
