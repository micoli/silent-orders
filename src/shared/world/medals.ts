import type { World } from './world'

export const MEDALS = ['fast', 'ghost', 'bloodless'] as const
export type Medal = (typeof MEDALS)[number]

// What a won mission is worth. Losing earns nothing.
export const medalsOf = (
  { outcome, played, alerts, killed }: Pick<World, 'outcome' | 'played' | 'alerts' | 'killed'>,
  par: number,
): Medal[] => {
  if (outcome !== 'won') return []
  const earned: Record<Medal, boolean> = { fast: played <= par, ghost: alerts === 0, bloodless: killed === 0 }
  return MEDALS.filter((medal) => earned[medal])
}
