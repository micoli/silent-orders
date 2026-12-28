import { ERAS, type MissionJson, missionSchema } from './schema'

const files = import.meta.glob<MissionJson>('./missions/*.json', { eager: true, import: 'default' })

// From the easiest to the hardest, the training grounds first, the oldest era leading. Each is checked in full by the tests, not when the game starts.
export const MISSIONS: MissionJson[] = Object.values(files)
  .map((file) => missionSchema.parse(file))
  .sort((a, b) => a.rank - b.rank || ERAS.indexOf(a.era) - ERAS.indexOf(b.era))

// An era without a mission is not shown to the players.
export const PLAYABLE_ERAS = ERAS.filter((era) => MISSIONS.some((mission) => mission.era === era))

export const missionById = (id: string): MissionJson | undefined => MISSIONS.find((mission) => mission.id === id)

// Its place among the missions of its era, from 1; a training ground has none and gets 0.
export const numberInEra = ({ era, rank }: MissionJson): number =>
  MISSIONS.filter((mission) => mission.era === era && mission.rank > 0 && mission.rank <= rank).length

export const TRAINING_YARD = missionById('training-yard')!

export const isTraining = ({ rank }: MissionJson): boolean => rank === 0
