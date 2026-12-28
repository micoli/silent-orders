import { texts } from '../i18n/texts'
import { missionById, numberInEra } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'

// A draft has no number, unlike the training yard which has its own word for it.
export const orderReference = (mission: MissionJson): string =>
  missionById(mission.id) ? texts.orderNumber(numberInEra(mission)) : texts.draft
