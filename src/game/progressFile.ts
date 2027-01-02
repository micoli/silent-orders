import { z } from 'zod'
import { isKeptReplay } from './replay'
import { isKeptTree } from './saves'
import { inDatabase, isShelved, keepAllInDatabase, keptKeys, readKept } from './shelf'

const ROOT = 'silent-orders/'
const GAME = 'silent-orders'
const FORMAT = 1
const MEDALS = 'medals/'
const SAVES = 'saves/'
const REPLAYS = 'replays/'
const SETTINGS = ['name', 'sound', 'text-size', 'rules-open', 'specialist-names', 'last-mission']
const FAMILIES = [MEDALS, SAVES, REPLAYS, 'extra/']

// What the device keeps, by key without its root, as it is stored.
export type Progress = Record<string, string>

const fileSchema = z.object({ game: z.literal(GAME), format: z.literal(FORMAT), kept: z.record(z.string(), z.string()) })

// The token is left out on purpose: whoever holds it can take the place of the player in a shared game.
const travels = (key: string): boolean => SETTINGS.includes(key) || FAMILIES.some((family) => key.startsWith(family))

const isUsable = (key: string, value: string): boolean => {
  if (!travels(key)) return false
  if (key.startsWith(SAVES)) return isKeptTree(value)
  return !key.startsWith(REPLAYS) || isKeptReplay(value)
}

const usableOnly = (progress: Progress): Progress =>
  Object.fromEntries(Object.entries(progress).filter(([key, value]) => isUsable(key, value)))

export const collectProgress = (storage: Storage): Progress => {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)!).filter((key) => key.startsWith(ROOT))
  const stored = keys.map((key) => [key, storage.getItem(key)!])
  const shelved = inDatabase() ? keptKeys().map((key) => [key, readKept(key)!]) : []
  const entries = [...stored, ...shelved].map(([key, value]) => [key!.slice(ROOT.length), value!])
  return usableOnly(Object.fromEntries(entries))
}

export const writeProgress = (kept: Progress): string => JSON.stringify({ game: GAME, format: FORMAT, kept })

// Null when the text is not a progress file, or holds nothing this version can use.
export const readProgress = (text: string): Progress | null => {
  try {
    const progress = usableOnly(fileSchema.parse(JSON.parse(text)).kept)
    return Object.keys(progress).length ? progress : null
  } catch {
    return null
  }
}

export const progressCounts = (progress: Progress): { won: number; saved: number } => {
  const count = (family: string) => Object.keys(progress).filter((key) => key.startsWith(family)).length
  return { won: count(MEDALS), saved: count(SAVES) }
}

const medalsIn = (value: string | null): unknown[] => {
  try {
    const medals = JSON.parse(value ?? '[]')
    return Array.isArray(medals) ? medals : []
  } catch {
    return []
  }
}

const merged = (key: string, before: string | null, value: string): string =>
  key.startsWith(MEDALS) ? JSON.stringify([...new Set([...medalsIn(before), ...medalsIn(value)])]) : value

// Puts back what was there, null when it does not all fit.
const writeAll = (storage: Storage, entries: [string, string][]): (() => void) | null => {
  const before = new Map<string, string | null>()
  const undo = () => {
    // All removed first, so that the old values fit again.
    for (const place of before.keys()) storage.removeItem(place)
    for (const [place, old] of before) if (old !== null) storage.setItem(place, old)
  }
  try {
    for (const [place, value] of entries) {
      const old = storage.getItem(place)
      before.set(place, old)
      storage.setItem(place, merged(place.slice(ROOT.length), old, value))
    }
    return undo
  } catch {
    undo()
    return null
  }
}

// Everything or nothing: false when it does not fit, and the device keeps what it had.
export const restoreProgress = async (storage: Storage, progress: Progress): Promise<boolean> => {
  const entries = Object.entries(progress).map(([key, value]): [string, string] => [ROOT + key, value])
  const forDatabase = (key: string) => inDatabase() && isShelved(key)
  const undo = writeAll(
    storage,
    entries.filter(([key]) => !forDatabase(key)),
  )
  if (!undo) return false
  if (await keepAllInDatabase(entries.filter(([key]) => forDatabase(key)))) return true
  undo()
  return false
}
