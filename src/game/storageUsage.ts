import { keptKeys, readKept, removeKept } from './shelf'

export type StoredKind = 'saves' | 'replays'

export interface MissionUsage {
  mission: string
  saves: number
  replays: number
}

const prefixOf = (kind: StoredKind) => `silent-orders/${kind}/`

// A mission played with an extra specialist has games of its own: `mission+extra`.
const missionOf = (key: string, kind: StoredKind): string => key.slice(prefixOf(kind).length).split('+')[0]!

const keysOf = (kind: StoredKind): string[] => keptKeys().filter((key) => key.startsWith(prefixOf(kind)))

const bytesOf = (key: string): number => new Blob([key, readKept(key) ?? '']).size

// In bytes, every team together.
export const storageUsage = (): MissionUsage[] => {
  const usages = new Map<string, MissionUsage>()
  for (const kind of ['saves', 'replays'] as const) {
    for (const key of keysOf(kind)) {
      const mission = missionOf(key, kind)
      const usage = usages.get(mission) ?? { mission, saves: 0, replays: 0 }
      usage[kind] += bytesOf(key)
      usages.set(mission, usage)
    }
  }
  return [...usages.values()]
}

export const removeStored = (mission: string, kind: StoredKind): Promise<boolean> =>
  removeKept(keysOf(kind).filter((key) => missionOf(key, kind) === mission))
