import type { Entry } from './journal'
import type { World, WorldState } from './world'

export const MAX_NAMED = 50
export const MAX_AUTOMATIC = 10
export const NAME_LENGTH = 40
const AUTOMATIC_EVERY = 60

// What is told of a save without the world it keeps.
export interface SaveEntry {
  id: number
  // The save the mission was being played from, null for its start.
  parent: number | null
  named: boolean
  // Null until a player chooses one.
  name: string | null
  // Seconds since the first order.
  played: number
  // The last objective reached, and how many were.
  reached: number | null
  done: number
  // When it was made, in milliseconds.
  at: number
}

export interface Save extends SaveEntry {
  state: WorldState
  // All that was done since the start, absent when not known.
  journal?: Entry[]
}

// Plain data, never changed in place.
export interface SaveTree {
  saves: Save[]
  // The save the mission is being played from, null for its start.
  current: number | null
  next: number
}

export interface SaveOutline {
  saves: SaveEntry[]
  current: number | null
}

export const EMPTY_TREE: SaveTree = { saves: [], current: null, next: 1 }

const count = (flags: boolean[]) => flags.filter(Boolean).length

const saveOf = (tree: SaveTree, id: number | null) => tree.saves.find((save) => save.id === id)

const currentOf = (tree: SaveTree) => saveOf(tree, tree.current)

export const outlineOf = ({ saves, current }: SaveTree): SaveOutline => ({
  saves: saves.map(({ state: _, journal: __, ...entry }) => entry),
  current,
})

export const isFull = ({ saves }: SaveOutline): boolean => saves.filter(({ named }) => named).length >= MAX_NAMED

// Its children move up to its parent.
export const removeSave = (tree: SaveTree, id: number): SaveTree => {
  const removed = saveOf(tree, id)
  if (!removed) return tree
  const moveUp = (parent: number | null) => (parent === id ? removed.parent : parent)
  return {
    ...tree,
    saves: tree.saves.filter((save) => save !== removed).map((save) => ({ ...save, parent: moveUp(save.parent) })),
    current: moveUp(tree.current),
  }
}

const append = (tree: SaveTree, world: World, named: boolean, at: number, journal: Entry[] | null): SaveTree => {
  const parent = currentOf(tree)
  const { played, done } = world
  const fresh = done.findIndex((flag, i) => flag && !parent?.state.done[i])
  const save: Save = {
    id: tree.next,
    parent: tree.current,
    named,
    name: null,
    played,
    reached: fresh < 0 ? (parent?.reached ?? null) : fresh,
    done: count(done),
    at,
    state: world.save(),
    ...(journal && { journal: [...journal] }),
  }
  return { saves: [...tree.saves, save], current: save.id, next: tree.next + 1 }
}

// Null when there is no room for one more.
export const addNamed = (tree: SaveTree, world: World, at: number, journal: Entry[] | null = null): SaveTree | null =>
  isFull(tree) ? null : append(tree, world, true, at, journal)

// The oldest automatic save makes room, except `spared`.
export const addAutomatic = (
  tree: SaveTree,
  world: World,
  at: number,
  spared: number | null = null,
  journal: Entry[] | null = null,
): SaveTree => {
  const added = append(tree, world, false, at, journal)
  const automatic = added.saves.filter(({ named }) => !named)
  if (automatic.length <= MAX_AUTOMATIC) return added
  return removeSave(added, automatic.find(({ id }) => id !== spared)!.id)
}

// A save someone gave a name to is kept like any other named one.
export const renameSave = (tree: SaveTree, id: number, name: string): SaveTree => {
  const renamed = saveOf(tree, id)
  if (!renamed || (!renamed.named && isFull(tree))) return tree
  const chosen = name.trim().slice(0, NAME_LENGTH) || null
  return { ...tree, saves: tree.saves.map((save) => (save === renamed ? { ...save, named: true, name: chosen } : save)) }
}

// Whether something would be lost by leaving now.
export const hasProgress = (tree: SaveTree, world: World): boolean =>
  world.outcome === 'playing' && world.played > (currentOf(tree)?.played ?? 0)

const isSettled = ({ outcome, guards, specialists }: World) =>
  outcome === 'playing' &&
  specialists.every(({ condition }) => condition === 'up') &&
  !guards.some(({ condition, state }) => condition === 'up' && state === 'alert')

export const isAutomaticDue = (tree: SaveTree, world: World): boolean => {
  const last = currentOf(tree)
  const due = world.played - (last?.played ?? 0) >= AUTOMATIC_EVERY || count(world.done) > (last?.done ?? 0)
  return due && isSettled(world)
}

// The last named save on the way to where the mission is played from.
export const lastNamed = ({ saves, current }: SaveOutline): number | null => {
  const byId = new Map(saves.map((save) => [save.id, save]))
  let save = current === null ? undefined : byId.get(current)
  while (save && !save.named) save = save.parent === null ? undefined : byId.get(save.parent)
  return save?.id ?? null
}

// Goes on from a save. What was played since the last one is kept first.
export const loadSave = (tree: SaveTree, world: World, id: number, at: number, journal: Entry[] | null = null): SaveTree | null => {
  const wanted = saveOf(tree, id)
  if (!wanted) return null
  const kept = hasProgress(tree, world) ? addAutomatic(tree, world, at, id, journal) : tree
  const saves = Math.max(world.saves, wanted.state.saves)
  world.adopt(structuredClone(wanted.state))
  world.saves = saves
  return { ...kept, current: id }
}

export const stateToResume = (tree: SaveTree): WorldState | null => currentOf(tree)?.state ?? null
