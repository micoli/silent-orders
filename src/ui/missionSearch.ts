import { withoutIntonation } from '../shared/mission/intonation'
import type { LANGUAGES, MissionJson } from '../shared/mission/schema'

// Ignores case, accents and the shape of apostrophes.
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/’/g, "'").toLowerCase()

export const wordsOf = (query: string): string[] => fold(query).split(/\s+/).filter(Boolean)

export const matches = ({ name, briefing, context }: MissionJson, words: string[], language: (typeof LANGUAGES)[number]): boolean => {
  const text = fold([name, briefing, context].map((each) => withoutIntonation(each?.[language] ?? '')).join('\n'))
  return words.every((word) => text.includes(word))
}
