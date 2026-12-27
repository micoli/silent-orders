import type { SpecialistKind } from '../shared/mission/schema'

type Item = { id: number; kind: SpecialistKind } | { id: number; rendezvous: true }

export interface PlanGrid {
  // From 0.
  cells: { id: number; column: number }[]
  bars: { id: number; column: number }[]
  // Where the next step of each specialist goes.
  ends: Partial<Record<SpecialistKind, number>>
}

// Steps that may happen at the same time share a column, and a rendezvous has one of its own.
export const planGrid = (items: Item[], kinds: SpecialistKind[]): PlanGrid => {
  const [cells, bars]: [PlanGrid['cells'], PlanGrid['bars']] = [[], []]
  const startAt = (column: number): PlanGrid['ends'] => Object.fromEntries(kinds.map((kind) => [kind, column]))
  let ends = startAt(0)
  for (const item of items) {
    const column = 'rendezvous' in item ? Math.max(...Object.values(ends)) : ends[item.kind]!
    if ('rendezvous' in item) {
      bars.push({ id: item.id, column })
      ends = startAt(column + 1)
    } else {
      cells.push({ id: item.id, column })
      ends[item.kind] = column + 1
    }
  }
  return { cells, bars, ends }
}
