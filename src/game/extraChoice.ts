import { extrasFor } from '../shared/mission/extra'
import type { MissionJson, SpecialistKind } from '../shared/mission/schema'

const keyOf = (mission: string) => `silent-orders/extra/${mission}`

// Who the player last took along on a mission, null for nobody.
export const chosenExtra = (json: Pick<MissionJson, 'id' | 'team'>): SpecialistKind | null => {
  try {
    const kept = localStorage.getItem(keyOf(json.id))
    return extrasFor(json).find((kind) => kind === kept) ?? null
  } catch {
    return null
  }
}

export const keepExtra = (mission: string, extra: SpecialistKind | null): void => {
  try {
    if (extra) localStorage.setItem(keyOf(mission), extra)
    else localStorage.removeItem(keyOf(mission))
  } catch {
    // Only a full or forbidden storage: the mission is played with its own team.
  }
}
