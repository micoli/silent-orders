import script from '../sound/lines.json'

type Lines = Record<string, string[][]>

const SPELLED = /\[([^\]]+)\]\([^)]+\)/g

// What is said in a file of voices, as written in the script.
export const wordsOf = (name: string, variant: number): string | undefined => {
  const [who = '', situation = '', low] = name.split('-')
  const isGuard = who.startsWith('guard')
  const lines: Lines | undefined = isGuard ? script.guards.lines : (script.specialists as Record<string, { lines: Lines }>)[who]?.lines
  const takes = isGuard || low ? 1 : ((script.takes as Record<string, number>)[situation] ?? 1)
  return lines?.[situation]?.[Math.floor((variant - 1) / takes)]?.join(' · ').replace(SPELLED, '$1')
}
