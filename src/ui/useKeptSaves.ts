import { useState } from 'react'
import { keepTree, readTree } from '../game/saves'
import { outlineOf, removeSave, renameSave, type SaveTree } from '../shared/world/saveTree'

// The saves of a mission that is not being played.
export const useKeptSaves = (mission: string) => {
  const [, setChanges] = useState(0)
  const tree = readTree(mission)
  const keep = (next: SaveTree) => {
    keepTree(mission, next)
    setChanges((changes) => changes + 1)
  }
  return {
    saves: outlineOf(tree),
    choose: (save: number) => keep({ ...tree, current: save }),
    rename: (save: number, name: string) => keep(renameSave(tree, save, name)),
    remove: (save: number) => keep(removeSave(tree, save)),
  }
}
