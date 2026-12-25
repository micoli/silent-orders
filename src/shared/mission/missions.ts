import { type MissionJson, missionSchema } from './schema'

const files = import.meta.glob<MissionJson>('./missions/*.json', { eager: true, import: 'default' })

// From the easiest to the hardest. Each is checked in full by the tests, not when the game starts.
export const MISSIONS: MissionJson[] = Object.values(files)
  .map((file) => missionSchema.parse(file))
  .sort((a, b) => a.rank - b.rank)

export const missionById = (id: string): MissionJson | undefined => MISSIONS.find((mission) => mission.id === id)

export const TRAINING_YARD = missionById('training-yard')!
