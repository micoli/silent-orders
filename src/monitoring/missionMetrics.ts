import * as Sentry from '@sentry/react'
import { rankOf } from '../shared/mission/ranking'
import type { MissionJson } from '../shared/mission/schema'

type Counted = Pick<MissionJson, 'id' | 'name'>

// Named in one language, so that a mission is not counted apart for each.
const count = (metric: string, { id, name }: Counted) =>
  Sentry.metrics.count(metric, 1, { attributes: { mission_name: name.en, mission_index: rankOf(id) } })

export const countStarted = (mission: Counted) => count('mission.started', mission)

export const countWon = (mission: Counted) => count('mission.won', mission)
