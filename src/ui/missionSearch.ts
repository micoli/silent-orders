import { withoutIntonation } from '../shared/mission/intonation'
import type { LANGUAGES, MissionJson, ObjectiveJson } from '../shared/mission/schema'

// Ignores case, accents and the shape of apostrophes.
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/’/g, "'").toLowerCase()

export const wordsOf = (query: string): string[] => fold(query).split(/\s+/).filter(Boolean)

export const matches = ({ name, briefing, context }: MissionJson, words: string[], language: (typeof LANGUAGES)[number]): boolean => {
  const text = fold([name, briefing, context].map((each) => withoutIntonation(each?.[language] ?? '')).join('\n'))
  return words.every((word) => text.includes(word))
}

// A silent run is a bonus of nearly every mission, not a type of its own.
export const MISSION_KINDS = ['take', 'destroy', 'escort', 'reach'] as const
export type MissionKind = (typeof MISSION_KINDS)[number]

// Optional and hidden objectives do not tell the type of a mission, and the latter must not be given away.
const isOfKind = (objectives: ObjectiveJson[], kind: MissionKind) =>
  objectives.some((objective) => objective.kind === kind && !objective.optional && !objective.hidden)

export const isOfAllKinds = ({ objectives }: MissionJson, kinds: MissionKind[]): boolean =>
  kinds.every((kind) => isOfKind(objectives, kind))
