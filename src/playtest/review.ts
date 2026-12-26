import { insidePolygon } from '../shared/geometry/polygon'
import { edgesOf, runsAlong } from '../shared/geometry/segment'
import { compile, pointsOf, segmentOf } from '../shared/mission/compile'
import type { MissionJson } from '../shared/mission/schema'
import { type WatchName, watchersOf, watchNames } from '../shared/mission/watch'
import { World } from '../shared/world/world'
import { Forecast } from './forecast'
import { STEADY } from './player'
import { routesOf } from './routes'
import type { Walkthrough } from './walkthrough'

const STANDING = { crawling: false, uniform: null }

const closedRooms = ({ levels, links }: MissionJson): string[] =>
  levels.flatMap(({ rooms, doors }, level) =>
    rooms
      .filter(({ shape }) => {
        const points = pointsOf(shape)
        const isEntered = links.some(({ from, to }) => [from, to].some((end) => end.level === level && insidePolygon(points, end)))
        return !isEntered && !doors.some((door) => runsAlong(edgesOf(points), segmentOf(door)))
      })
      .map(({ name }) => `nobody can enter the room ${name}${level ? ` of level ${level}` : ''}`),
  )

// What makes a mission dull although it can be won: guards who watch nothing of use, objectives nobody watches, rooms without a way in.
export const weaknessesOf = (json: MissionJson, steps: Walkthrough): string[] => {
  const mission = compile(json)
  const forecast = new Forecast(mission, new World(mission), STEADY.caution)
  const names = watchersOf(mission)
  const useful = new Set<WatchName>()
  const unwatched = routesOf(mission, steps).flatMap(({ step, spots }) => {
    const watchers = new Set(spots.flatMap((spot) => [...forecast.watchersAt(spot, STANDING).keys()]).map((id) => names[id]!))
    for (const name of watchers) useful.add(name)
    const order = steps[step]
    return order && ('take' in order || 'charge' in order) && spots.length && !watchers.size
      ? [`nobody watches the direct way of step ${step} ${JSON.stringify(order)}`]
      : []
  })
  const idle = watchNames(mission).filter((name) => !useful.has(name))
  return [...closedRooms(json), ...unwatched, ...(idle.length ? [`these watch no direct way: ${idle.join(', ')}`] : [])]
}
