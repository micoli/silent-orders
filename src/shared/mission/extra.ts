import { distance } from '../geometry/polygon'
import { canWalkStraight } from '../space/path'
import { compile, NODE_STEP } from './compile'
import { type MissionJson, SPECIALISTS, type SpecialistKind, type Spot } from './schema'

const ELBOW_ROOM = 1

// Who may come along: those the mission does not call for.
export const extrasFor = ({ team, dogs }: Pick<MissionJson, 'team' | 'dogs'>): SpecialistKind[] =>
  SPECIALISTS.filter((kind) => !team.some(({ specialist }) => specialist === kind) && (kind !== 'handler' || !!dogs?.length))

// The closest place to a teammate from where one can walk to them, and which nobody takes.
const startBeside = (json: MissionJson): Spot => {
  const mission = compile(json)
  const starts = json.team.map(({ start }) => start)
  const places = starts.flatMap((mate) =>
    Array.from(mission.levels[mate.level]!.free, (free, i) => ({ free, x: (i % mission.columns) * NODE_STEP, y: Math.floor(i / mission.columns) * NODE_STEP })) // biome-ignore format: a grid
      .filter(({ free }) => free)
      .map(({ x, y }) => ({ mate, spot: { level: mate.level, x, y }, gap: distance(mate, { x, y }) })),
  )
  const isApart = (spot: Spot) => starts.every((start) => start.level !== spot.level || distance(start, spot) >= ELBOW_ROOM)
  const beside = places
    .sort((a, b) => a.gap - b.gap)
    .find(({ mate, spot }) => isApart(spot) && canWalkStraight(mission, spot.level, mate, spot))
  return beside?.spot ?? starts[0]!
}

// The mission with one more specialist, or as it is when they may not come.
export const withExtra = (json: MissionJson, extra: SpecialistKind | null): MissionJson => {
  if (!extra || !extrasFor(json).includes(extra)) return json
  return { ...json, team: [...json.team, { specialist: extra, start: startBeside(json) }] }
}
