import { memo } from 'react'
import { CATALOG } from '../shared/mission/catalog'
import { pointsOf } from '../shared/mission/compile'
import type { FurnitureJson, MissionJson, ShapeJson, SurfaceKind } from '../shared/mission/schema'

// As on a photograph taken from a plane: only light and dark.
const TONES: Record<SurfaceKind, string> = {
  grass: '#777566',
  dirt: '#8d8672',
  sand: '#b9b199',
  snow: '#d4d0c2',
  road: '#a29b87',
  concrete: '#b3ac98',
  wood: '#c2bba6',
  tile: '#c9c3b0',
  carpet: '#a8a08b',
  metal: '#a39d8b',
  regolith: '#9d937d',
  deck: '#98948a',
  water: '#4b4c46',
  space: '#1d1e1c',
}
const TREES = [
  'tree',
  'pine',
  'snowy-pine',
  'palm',
  'bush',
  'dead-tree',
  'baobab',
  'acacia',
  'jungle-tree',
  'banana-tree',
  'bamboo',
  'cactus',
]

const line = (shape: ShapeJson) =>
  pointsOf(shape)
    .map(({ x, y }) => `${x},${y}`)
    .join(' ')

const piece = ({ model, x, y, turn }: FurnitureJson, i: number, dark = false) => {
  if (TREES.includes(model)) return <circle key={i} cx={x} cy={y} r={0.9} fill={dark ? undefined : '#4c4d42'} />
  const { width, depth } = CATALOG.get(model) ?? { width: 1, depth: 1 }
  const [w, h] = turn % 2 ? [depth, width] : [width, depth]
  return <rect key={i} x={x - w / 2} y={y - h / 2} width={w} height={h} fill={dark ? undefined : '#6d6a5c'} />
}

interface Props {
  mission: MissionJson
  // With the start, the targets and the way out drawn on it.
  marked?: boolean
}

export const ReconMap = memo(({ mission, marked = false }: Props) => {
  const { width, height, ground, objectives, extraction, team } = mission
  const outside = mission.levels[0]!
  const targets = objectives
    .filter(({ hidden }) => !hidden)
    .flatMap((each) => (each.kind === 'take' ? [each.at] : each.kind === 'destroy' ? [each.target] : []))
  const start = team[0]!.start
  return (
    <svg
      className="recon"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio={marked ? 'xMidYMid meet' : 'xMidYMid slice'}
      aria-hidden="true"
    >
      <rect width={width} height={height} fill={TONES[ground]} />
      {outside.surfaces.map(({ kind, shape }, i) => (
        <polygon key={i} points={line(shape)} fill={TONES[kind]} />
      ))}
      <g transform="translate(.5 .7)" fill="#2b2a24" opacity=".55">
        {outside.rooms.map(({ shape }, i) => (
          <polygon key={i} points={line(shape)} />
        ))}
        {outside.furniture.map((each, i) => piece(each, i, true))}
      </g>
      {outside.furniture.map((each, i) => piece(each, i))}
      {outside.rooms.map(({ shape }, i) => (
        <polygon key={i} points={line(shape)} fill="#cdc6b2" stroke="#57544a" strokeWidth=".25" />
      ))}
      {mission.levels
        .slice(1)
        .flatMap(({ rooms }, level) =>
          rooms.map(({ shape }, i) => (
            <polygon key={`${level}-${i}`} points={line(shape)} fill="#dcd6c5" stroke="#57544a" strokeWidth=".2" />
          )),
        )}
      {[...outside.walls, ...outside.fences].map(({ from, to }, i) => (
        <line key={i} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke="#3c3b33" strokeWidth=".2" />
      ))}
      {marked && (
        <g className="marks">
          {targets.map(({ x, y }, i) => (
            <circle key={i} cx={x} cy={y} r={1.7} />
          ))}
          <polygon className="exit" points={line(extraction.shape)} />
          <path className="start" d={`M${start.x - 1.2} ${start.y - 1.2}l2.4 2.4m0-2.4l-2.4 2.4`} />
        </g>
      )}
    </svg>
  )
})
