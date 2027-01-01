import * as Sentry from '@sentry/react'
import { dropStray, openDatabase, readAll, readStray, transact } from './database'
import { mergeKeptTrees } from './saves'
import { localKeys, useDatabase } from './shelf'

// Past this, the game starts on localStorage rather than keeping the player waiting.
const LIMIT_MS = 15_000

const SAVES = 'silent-orders/saves/'

const localEntries = (): [string, string][] => {
  try {
    return localKeys().map((key) => [key, localStorage.getItem(key)!])
  } catch {
    return []
  }
}

// A replay does not tell when it was made: the one of the database is never replaced.
const resolve = (key: string, kept: string | undefined, found: string): string => {
  if (kept === undefined) return found
  return key.startsWith(SAVES) ? mergeKeptTrees(kept, found) : kept
}

const move = async (found: [string, string][], isLate: () => boolean): Promise<void> => {
  const database = await openDatabase()
  const stray = await readStray()
  const moved = new Map(stray)
  for (const [key, value] of found) moved.set(key, resolve(key, moved.get(key), value))
  const written = new Map<string, string>()
  if (moved.size) {
    await transact(database, 'readwrite', (store) => {
      for (const [key, value] of moved) {
        const request = store.get(key)
        request.onsuccess = () => {
          const merged = resolve(key, request.result, value)
          written.set(key, merged)
          store.put(merged, key)
        }
      }
    })
  }
  const kept = await readAll(database)
  if ([...moved.keys()].some((key) => !written.has(key) || kept.get(key) !== written.get(key)))
    throw new Error('Migration read back differs')
  if (isLate()) return database.close()
  useDatabase(database, kept)
  if (stray.length) dropStray()
  // One written again in the meantime, by another tab, waits for the next start.
  for (const [key, value] of found) if (localStorage.getItem(key) === value) localStorage.removeItem(key)
}

// Never rejects: on any failure the game goes on with localStorage, left as it was.
export const openKeptGames = async (onMigrating: () => void): Promise<void> => {
  if (typeof indexedDB === 'undefined') return
  const found = localEntries()
  if (found.length) onMigrating()
  let late = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      late = true
      reject(new Error('Database too slow'))
    }, LIMIT_MS)
  })
  try {
    await Promise.race([move(found, () => late), limit])
  } catch (error) {
    Sentry.captureException(error)
  } finally {
    clearTimeout(timer)
  }
}
