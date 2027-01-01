import type { MissionJson } from '../shared/mission/schema'

// What is drawn anew for each era; without a suffix, a model is the one of 1943.
export const DATED = [
  'infiltrator',
  'marksman',
  'sapper',
  'diver',
  'spy',
  'technician',
  'handler',
  'car',
  'black-car',
  'jeep',
  'truck',
  'van',
  'armoured',
  'tank',
  'forklift',
  'wagon',
  'locomotive',
  'boat',
  'helicopter',
  'passer-coat',
  'passer-dress',
  'passer-worker',
]

// The dog handler has no place among the stars.
export const isDrawnIn = (model: string, era: MissionJson['era']): boolean => model !== 'handler' || era !== '2350'

export const inEra = (model: string, era: MissionJson['era']): string =>
  era === '1943' || !DATED.includes(model) ? model : `${model}-${era}`
