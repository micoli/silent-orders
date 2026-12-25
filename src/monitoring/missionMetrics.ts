import * as Sentry from '@sentry/react'
import type { MissionJson } from '../shared/mission/schema'

type Counted = Pick<MissionJson, 'name' | 'rank'>

// Named in one language, so that a mission is not counted apart for each.
const count = (metric: string, { name, rank }: Counted) =>
  Sentry.metrics.count(metric, 1, { attributes: { mission_name: name.en, mission_index: rank } })

export const countStarted = (mission: Counted) => count('mission.started', mission)

export const countWon = (mission: Counted) => count('mission.won', mission)
