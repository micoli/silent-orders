import type { Click } from './player'
import type { Walkthrough } from './walkthrough'

const idOf = (path: string) => path.split('/').at(-1)!.replace('.json', '')
const byId = <T>(files: Record<string, T>) => new Map(Object.entries(files).map(([path, file]) => [idOf(path), file]))

export const WALKTHROUGHS = byId(
  import.meta.glob<Walkthrough>(['./walkthroughs/*.json', './variants/walkthroughs/*.json'], { eager: true, import: 'default' }),
)
// The orders of a won game, as given by the player of this folder.
export const SOLUTIONS = byId(
  import.meta.glob<Click[]>(['./solutions/*.json', './variants/solutions/*.json'], { eager: true, import: 'default' }),
)
