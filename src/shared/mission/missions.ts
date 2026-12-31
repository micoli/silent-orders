import { rankOf } from './ranking'
import { ERAS, type MissionJson, missionSchema } from './schema'
import { applyVariant, baseIdOf, type VariantJson, variantSchema } from './variant'

const files = import.meta.glob<MissionJson>('./missions/*.json', { eager: true, import: 'default' })

// From the easiest to the hardest, the training grounds first, the oldest era leading. Each is checked in full by the tests, not when the game starts.
export const MISSIONS: MissionJson[] = Object.values(files)
  .map((file) => missionSchema.parse(file))
  .sort((a, b) => rankOf(a.id) - rankOf(b.id) || ERAS.indexOf(a.era) - ERAS.indexOf(b.era))

// An era without a mission is not shown to the players.
export const PLAYABLE_ERAS = ERAS.filter((era) => MISSIONS.some((mission) => mission.era === era))

const changes = import.meta.glob<VariantJson>('./variants/*.json', { eager: true, import: 'default' })

// The evolved versions, which are not entries of the list.
export const VARIANTS: MissionJson[] = Object.values(changes).map((file) => {
  const variant = variantSchema.parse(file)
  return applyVariant(MISSIONS.find(({ id }) => id === variant.base)!, variant)
})

export const missionById = (id: string): MissionJson | undefined => [...MISSIONS, ...VARIANTS].find((mission) => mission.id === id)

export const variantOf = (id: string): MissionJson | undefined => VARIANTS.find((mission) => baseIdOf(mission.id) === baseIdOf(id))

// Its place among the missions of its era, from 1; a training ground has none and gets 0.
export const numberInEra = ({ era, id }: MissionJson): number =>
  MISSIONS.filter((mission) => mission.era === era && rankOf(mission.id) > 0 && rankOf(mission.id) <= rankOf(id)).length

export const TRAINING_YARD = missionById('training-yard')!

export const isTraining = ({ id }: MissionJson): boolean => rankOf(id) === 0
