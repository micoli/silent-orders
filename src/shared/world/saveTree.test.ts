import { describe, expect, it } from 'vitest'
import {
  addAutomatic,
  addNamed,
  EMPTY_TREE,
  hasProgress,
  isAutomaticDue,
  isFull,
  lastNamed,
  loadSave,
  MAX_AUTOMATIC,
  MAX_NAMED,
  removeSave,
  renameSave,
  type SaveTree,
  stateToResume,
} from './saveTree'
import { at, run, sentry, worldOf } from './world.fixture'

const game = (more = {}) => worldOf(more)
const family = ({ saves }: SaveTree) => saves.map(({ id, parent }) => [id, parent])
const TAPES = { kind: 'take', name: { fr: 'Bandes', en: 'Tapes' }, item: 'documents', at: at(10, 10) }

describe('a save tree', () => {
  it('starts a branch when playing goes on from an older save', () => {
    const world = game()
    let tree = addNamed(EMPTY_TREE, world, 0)!
    run(world, 2)
    tree = addNamed(tree, world, 0)!
    tree = loadSave(tree, world, 1, 0)!
    expect(world.time).toBe(0)
    run(world, 1)
    tree = addNamed(tree, world, 0)!
    expect(family(tree)).toEqual([
      [1, null],
      [2, 1],
      [3, 1],
    ])
  })

  it('keeps what was played before loading, unless nothing was or the mission is over', () => {
    const world = game()
    const saved = addNamed(EMPTY_TREE, world, 0)!
    expect(loadSave(saved, world, 1, 0)!.saves).toHaveLength(1)
    run(world, 2)
    const loaded = loadSave(saved, world, 1, 0)!
    expect(loaded.saves.map(({ named }) => named)).toEqual([true, false])
    expect(loaded.current).toBe(1)
    run(world, 2)
    world.outcome = 'lost'
    expect(loadSave(saved, world, 1, 0)!.saves).toHaveLength(1)
    expect(world.outcome).toBe('playing')
  })

  it('never lowers the count of saves by loading', () => {
    const world = game()
    const tree = addNamed(EMPTY_TREE, world, 0)!
    world.saves = 3
    loadSave(tree, world, 1, 0)
    expect(world.saves).toBe(3)
  })

  it('drops the oldest automatic save, whose children move up', () => {
    const world = game()
    let tree = addNamed(EMPTY_TREE, world, 0)!
    for (let i = 0; i <= MAX_AUTOMATIC; i++) tree = addAutomatic(tree, world, 0)
    expect(tree.saves).toHaveLength(MAX_AUTOMATIC + 1)
    expect(family(tree).slice(0, 2)).toEqual([
      [1, null],
      [3, 1],
    ])
  })

  it('does not drop the save about to be loaded', () => {
    const world = game()
    let tree: SaveTree = EMPTY_TREE
    for (let i = 0; i < MAX_AUTOMATIC; i++) tree = addAutomatic(tree, world, 0)
    run(world, 1)
    tree = loadSave(tree, world, 1, 0)!
    expect(tree.saves.map(({ id }) => id)).toContain(1)
    expect(stateToResume(tree)!.time).toBe(0)
  })

  it('refuses a named save too many', () => {
    const world = game()
    let tree = addAutomatic(EMPTY_TREE, world, 0)
    for (let i = 0; i < MAX_NAMED; i++) tree = addNamed(tree, world, 0)!
    expect(isFull(tree)).toBe(true)
    expect(addNamed(tree, world, 0)).toBeNull()
    expect(renameSave(tree, 1, 'Mine')).toBe(tree)
  })

  it('goes on from the parent of a deleted save', () => {
    const world = game()
    const tree = addNamed(addNamed(EMPTY_TREE, world, 0)!, world, 0)!
    expect(removeSave(tree, 2).current).toBe(1)
    expect(family(removeSave(tree, 1))).toEqual([[2, null]])
  })

  it('makes a named save of a renamed one, and gives the usual name back', () => {
    const tree = addAutomatic(EMPTY_TREE, game(), 0)
    const renamed = renameSave(tree, 1, '  Before the fence ')
    expect(renamed.saves[0]).toMatchObject({ named: true, name: 'Before the fence' })
    expect(renameSave(renamed, 1, ' ').saves[0]!.name).toBeNull()
  })

  it('finds the last named save of the branch, not of the tree', () => {
    const world = game()
    let tree = addNamed(EMPTY_TREE, world, 0)!
    tree = addNamed(tree, world, 0)!
    tree = addAutomatic({ ...tree, current: 1 }, world, 0)
    expect(lastNamed(tree)).toBe(1)
    expect(lastNamed({ ...tree, current: null })).toBeNull()
  })

  it('is due an automatic save after a minute of play', () => {
    const world = game()
    run(world, 59)
    expect(isAutomaticDue(EMPTY_TREE, world)).toBe(false)
    run(world, 2)
    expect(isAutomaticDue(EMPTY_TREE, world)).toBe(true)
    const tree = addAutomatic(EMPTY_TREE, world, 0)
    expect(isAutomaticDue(tree, world)).toBe(false)
    expect(hasProgress(tree, world)).toBe(false)
  })

  it('is due one once an objective is reached, and remembers which', () => {
    const world = game({ objectives: [TAPES] })
    expect(isAutomaticDue(EMPTY_TREE, world)).toBe(false)
    world.done[0] = true
    expect(isAutomaticDue(EMPTY_TREE, world)).toBe(true)
    const tree = addNamed(addAutomatic(EMPTY_TREE, world, 0), world, 0)!
    expect(tree.saves.map(({ reached }) => reached)).toEqual([0, 0])
  })

  it('waits for an alert to end and for everyone to be up', () => {
    const world = game({ guards: [sentry(20, 20, 0)] })
    world.done = [true]
    world.guards[0]!.state = 'alert'
    expect(isAutomaticDue(EMPTY_TREE, world)).toBe(false)
    world.guards[0]!.state = 'search'
    expect(isAutomaticDue(EMPTY_TREE, world)).toBe(true)
    world.specialists[0]!.condition = 'down'
    expect(isAutomaticDue(EMPTY_TREE, world)).toBe(false)
  })
})
