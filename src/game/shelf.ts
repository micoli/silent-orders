import { openDatabase, transact } from './database'

// Where saves and replays are kept: the database once opened, localStorage otherwise.
export const FAMILIES = ['silent-orders/saves/', 'silent-orders/replays/']

export const isShelved = (key: string): boolean => FAMILIES.some((family) => key.startsWith(family))

let database: IDBDatabase | null = null
// What the database holds, so that it can be read at once.
let cache = new Map<string, string>()
// Tells the other tabs what was written.
let channel: BroadcastChannel | null = null
const listeners = new Set<() => void>()

export const inDatabase = (): boolean => database !== null

export const useDatabase = (opened: IDBDatabase, kept: Map<string, string>): void => {
  database = opened
  cache = kept
  if (typeof BroadcastChannel === 'undefined') return
  channel = new BroadcastChannel('silent-orders/games')
  channel.onmessage = ({ data }: MessageEvent<[string, string | null][]>) => {
    for (const [key, value] of data) {
      if (value === null) cache.delete(key)
      else cache.set(key, value)
    }
  }
}

export const leaveDatabase = (): void => {
  database?.close()
  channel?.close()
  database = null
  channel = null
  cache = new Map()
}

export const localKeys = (): string[] => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!).filter(isShelved)

export const keptKeys = (): string[] => (database ? [...cache.keys()] : localKeys())

export const readKept = (key: string): string | null => (database ? (cache.get(key) ?? null) : localStorage.getItem(key))

// The connection may have been closed by the browser: a second try opens it again.
const commit = async (use: (store: IDBObjectStore) => void): Promise<void> => {
  try {
    await transact(database!, 'readwrite', use)
  } catch {
    database = await openDatabase()
    await transact(database, 'readwrite', use)
  }
}

const putLatest = (store: IDBObjectStore, key: string): void => {
  const value = cache.get(key)
  // Removed while the write was waiting.
  if (value === undefined) store.delete(key)
  else store.put(value, key)
}

// False when it is known at once that it cannot be stored. The database only tells later, through `onRefused`.
export const keepKept = (key: string, value: string, onRefused?: () => void): boolean => {
  if (!database) {
    try {
      localStorage.setItem(key, value)
      return true
    } catch {
      return false
    }
  }
  cache.set(key, value)
  // The latest value, so that a late second try never brings back an older one.
  void commit((store) => putLatest(store, key)).then(
    () => channel?.postMessage([[key, cache.get(key) ?? null]]),
    () => {
      if (cache.get(key) === value) onRefused?.()
    },
  )
  return true
}

// All or nothing, and only in the database.
export const keepAllInDatabase = async (entries: [string, string][]): Promise<boolean> => {
  if (!entries.length) return true
  try {
    await commit((store) => {
      for (const [key, value] of entries) store.put(value, key)
    })
  } catch {
    return false
  }
  for (const [key, value] of entries) cache.set(key, value)
  channel?.postMessage(entries)
  return true
}

// False when it is still there.
export const removeKept = async (keys: string[]): Promise<boolean> => {
  if (database) {
    try {
      await commit((store) => {
        for (const key of keys) store.delete(key)
      })
    } catch {
      return false
    }
    for (const key of keys) cache.delete(key)
    channel?.postMessage(keys.map((key) => [key, null]))
  }
  // Also what another tab may have left there, which the next start would move back.
  try {
    for (const key of keys) localStorage.removeItem(key)
    return true
  } catch {
    return database !== null
  }
}

export const onUnsaved = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const reportUnsaved = (): void => {
  for (const listener of listeners) listener()
}
