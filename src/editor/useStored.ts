import { useState } from 'react'

const read = <T>(key: string, fallback: T): T => {
  try {
    const stored = localStorage.getItem(key)
    return stored === null ? fallback : (JSON.parse(stored) as T)
  } catch {
    return fallback
  }
}

// A state the browser keeps from one visit to the next.
export const useStored = <T>(key: string, fallback: T) => {
  const [value, setValue] = useState<T>(() => read(key, fallback))
  const store = (next: T) => {
    setValue(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {}
  }
  return [value, store] as const
}
