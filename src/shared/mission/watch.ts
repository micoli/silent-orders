import type { MissionJson } from './schema'

const KINDS = { guards: 'guard', vehicles: 'vehicle', cameras: 'camera', drones: 'drone' } as const
type List = keyof typeof KINDS

// An element of the mission that watches, by its kind and its place in its list, from 0: `camera 1`.
export type WatchName = `${(typeof KINDS)[List]} ${number}`

// As written in a definition, where any of the lists may be left out.
export interface Watch {
  guards?: Pick<Partial<MissionJson['guards'][number]>, 'followers'>[]
  vehicles?: { crew: unknown[] }[]
  cameras?: unknown[]
  drones?: unknown[]
}

const named = (list: List, counts: number[]): WatchName[] =>
  counts.flatMap((count, index) => Array.from({ length: count }, () => `${KINDS[list]} ${index}` as const))

// The element each guard of the game comes from, in the order of their ids: followers and crews have ids of their own.
export const watchersOf = ({ guards = [], vehicles = [], cameras = [], drones = [] }: Watch): WatchName[] => [
  ...named('guards', guards.map(({ followers = 0 }) => 1 + followers)), // biome-ignore format: one list a line
  ...named('vehicles', vehicles.map(({ crew }) => crew.length)), // biome-ignore format: one list a line
  ...named('cameras', cameras.map(() => 1)), // biome-ignore format: one list a line
  ...named('drones', drones.map(() => 1)), // biome-ignore format: one list a line
]

export const watchNames = (watch: Watch): WatchName[] => [...new Set(watchersOf(watch))]
