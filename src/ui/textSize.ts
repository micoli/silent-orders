const KEY = 'silent-orders/text-size'
export const TEXT_SIZES = [0.85, 1, 1.2, 1.4, 1.7]
const USUAL = 1

export const readTextSize = (kept: string | null): number => TEXT_SIZES.find((size) => String(size) === kept) ?? USUAL

const load = (): number => {
  try {
    return readTextSize(localStorage.getItem(KEY))
  } catch {
    return USUAL
  }
}

const listeners = new Set<() => void>()
let current: number | null = null

export const textSize = (): number => (current ??= load())

export const onTextSize = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Undefined past the smallest or the largest.
export const nextTextSize = (size: number, step: -1 | 1): number | undefined => TEXT_SIZES[TEXT_SIZES.indexOf(size) + step]

export const applyTextSize = (): void => document.documentElement.style.setProperty('--text-size', String(textSize()))

export const changeTextSize = (size: number): void => {
  current = size
  try {
    localStorage.setItem(KEY, String(size))
  } catch {
    // Still applied until the game is closed.
  }
  applyTextSize()
  for (const listener of listeners) listener()
}
