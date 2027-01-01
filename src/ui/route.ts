import { cleanCode, isCode } from '../net/identity'
import { missionById, PLAYABLE_ERAS } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'

export type Route =
  | { screen: 'title' | 'news' | 'progress' | 'together' }
  | { screen: 'operations'; era: MissionJson['era']; unfinished?: boolean; mission?: string }
  | { screen: 'play' | 'lesson'; mission: string }
  | { screen: 'room'; code: string; era?: MissionJson['era'] }
  // The whole recorded game travels in the address.
  | { screen: 'replay'; data: string }

const TITLE: Route = { screen: 'title' }
const UNFINISHED = 'unfinished'

const eraOf = (mission: string | undefined) => (mission ? missionById(mission)?.era : undefined)

// `narrowed` is the filter of an entry whose address names a mission, and so does not say it.
export const parseRoute = (hash: string, search: string, narrowed = false): Route => {
  const [screen, ...parts] = hash.replace(/^#\/?|\?.*$/g, '').split('/')
  const mission = parts.find((part) => missionById(part))
  const era = PLAYABLE_ERAS.find((each) => parts.includes(each))
  const unfinished = parts.includes(UNFINISHED) || (!!mission && narrowed) || undefined
  if (screen === 'news' || screen === 'progress' || screen === 'together') return { screen }
  if (screen === 'operations') return { screen, era: era ?? eraOf(mission) ?? PLAYABLE_ERAS[0]!, unfinished, mission }
  if ((screen === 'play' || screen === 'lesson') && mission) return { screen, mission }
  if (screen === 'replay' && parts[0]) return { screen, data: parts[0] }
  if (screen !== 'room') return TITLE
  const code = cleanCode(new URLSearchParams(search).get('room') ?? '')
  return isCode(code) ? { screen, code, era } : TITLE
}

const hashOf = (route: Route) => {
  if (route.screen === 'title') return ''
  if (route.screen === 'replay') return `#/replay/${route.data}`
  const mission = 'mission' in route ? route.mission : undefined
  const era = 'era' in route ? route.era : eraOf(mission)
  const filter = !mission && 'unfinished' in route && route.unfinished ? UNFINISHED : undefined
  return `#/${[route.screen, era, filter, mission].filter(Boolean).join('/')}`
}

// The code of a room stays in the query, where invitations carry it.
export const urlOf = (route: Route, current: string) => {
  const url = new URL(current)
  if (route.screen === 'room') url.searchParams.set('room', route.code)
  else if (route.screen !== 'together') url.searchParams.delete('room')
  url.hash = hashOf(route)
  return url.href
}
