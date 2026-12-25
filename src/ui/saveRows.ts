import type { SaveEntry } from '../shared/world/saveTree'

export interface SaveRow {
  entry: SaveEntry
  // How many forks lead to it.
  depth: number
  // How many saves fold behind it, 0 when it does not start a branch.
  behind: number
}

// Saves that follow each other stay at the same depth: only a fork goes deeper.
export const saveRows = (saves: SaveEntry[], folded: ReadonlySet<number>): SaveRow[] => {
  const childrenOf = (id: number | null) => saves.filter(({ parent }) => parent === id)
  const sizeOf = (id: number): number => childrenOf(id).reduce((sum, child) => sum + 1 + sizeOf(child.id), 0)
  const rowsFrom = (parent: number | null, depth: number): SaveRow[] => {
    const children = childrenOf(parent)
    const forks = children.length > 1
    const inside = forks && parent !== null ? depth + 1 : depth
    return children.flatMap((entry) => {
      const row = { entry, depth: inside, behind: forks ? sizeOf(entry.id) : 0 }
      return forks && folded.has(entry.id) ? [row] : [row, ...rowsFrom(entry.id, inside)]
    })
  }
  return rowsFrom(null, 0)
}
