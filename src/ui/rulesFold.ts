const KEY = 'silent-orders/rules-open'

// Null as long as the player never folded or unfolded them.
export const keptRulesOpen = (): boolean | null => {
  try {
    const kept = localStorage.getItem(KEY)
    return kept === null ? null : kept === 'true'
  } catch {
    return null
  }
}

export const keepRulesOpen = (open: boolean): void => {
  try {
    localStorage.setItem(KEY, String(open))
  } catch {
    // Forgotten once the window is closed.
  }
}
