import type { MissionJson } from '../shared/mission/schema'

// What is drawn anew for each era; without a suffix, a model is the one of 1943.
export const DATED = [
  'infiltrator',
  'marksman',
  'sapper',
  'diver',
  'spy',
  'technician',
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
]

// Nothing is drawn for 2350 yet.
export const drawnEra = (era: MissionJson['era']) => (era === '2350' ? '2020s' : era)

export const inEra = (model: string, era: MissionJson['era']): string =>
  era === '1943' || !DATED.includes(model) ? model : `${model}-${drawnEra(era)}`
