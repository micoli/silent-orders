import { useState } from 'react'
import { keepTree, readTree } from '../game/saves'
import { outlineOf, removeSave, renameSave, type SaveTree } from '../shared/world/saveTree'

// The saves of a game that is not being played.
export const useKeptSaves = (game: string) => {
  const [, setChanges] = useState(0)
  const tree = readTree(game)
  const keep = (next: SaveTree) => {
    keepTree(game, next)
    setChanges((changes) => changes + 1)
  }
  return {
    saves: outlineOf(tree),
    // Null for the start of the mission.
    choose: (save: number | null) => keep({ ...tree, current: save }),
    rename: (save: number, name: string) => keep(renameSave(tree, save, name)),
    remove: (save: number) => keep(removeSave(tree, save)),
  }
}
