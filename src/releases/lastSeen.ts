const KEY = 'silent-orders/release-seen'

export const keepSeen = (tag: string): void => {
  try {
    localStorage.setItem(KEY, tag)
  } catch {
    // The notes simply come back next time.
  }
}

// A new player starts at the current release: nothing is new to them.
export const readSeen = (current: string): string => {
  try {
    const seen = localStorage.getItem(KEY)
    if (seen) return seen
  } catch {
    return current
  }
  keepSeen(current)
  return current
}
