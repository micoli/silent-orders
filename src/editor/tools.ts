import type { Point } from '../shared/geometry/polygon'
import type { ItemName } from '../shared/mission/catalog'
import type { GuardKind, MissionJson, SpecialistKind, SurfaceKind } from '../shared/mission/schema'
import { SPECIALISTS } from '../shared/mission/schema'
import { add, replace } from './edits'
import { elementAt, type Selection } from './elements'

export const TOOLS = {
  select: { label: 'Select', key: 'v', icon: '↖' },
  room: { label: 'Room', key: 'r', icon: '▣' },
  floor: { label: 'Floor', key: 'f', icon: '▦' },
  surface: { label: 'Surface', key: 'u', icon: '▨' },
  wall: { label: 'Wall', key: 'w', icon: '▬' },
  fence: { label: 'Fence', key: 'e', icon: '┄' },
  door: { label: 'Door', key: 'd', icon: '🚪' },
  furniture: { label: 'Furniture', key: 'm', icon: '📦' },
  ladder: { label: 'Ladder', key: 'l', icon: '🪜' },
  stairs: { label: 'Stairs', key: 's', icon: '📶' },
  guard: { label: 'Guard', key: 'g', icon: '💂' },
  alarm: { label: 'Alarm', key: 'a', icon: '🚨' },
  reinforcements: { label: 'Reinforcements', key: 'n', icon: '🚚' },
  start: { label: 'Specialist', key: 't', icon: '🥷' },
  take: { label: 'Take', key: 'k', icon: '💼' },
  destroy: { label: 'Destroy', key: 'b', icon: '💥' },
  reach: { label: 'Reach', key: 'h', icon: '📍' },
  restricted: { label: 'Restricted', key: 'c', icon: '⛔' },
  climb: { label: 'Climb', key: 'i', icon: '🌿' },
  extraction: { label: 'Extraction', key: 'x', icon: '🏁' },
} as const

export type Tool = keyof typeof TOOLS

export interface Options {
  model: string
  turn: number
  surface: SurfaceKind
  guard: GuardKind
  item: ItemName
}

const GOAL = { name: { fr: 'Objectif', en: 'Objective' }, optional: false }

// Drawn by dragging from a corner or an end to the other; the others are placed with a click.
export const isDragged = (tool: Tool) =>
  ['room', 'floor', 'surface', 'extraction', 'wall', 'fence', 'door', 'ladder', 'stairs', 'climb', 'reach', 'restricted'].includes(tool)

export interface Outcome {
  json: MissionJson
  selection: Selection | null
}

const rectangle = (a: Point, b: Point) => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  width: Math.abs(a.x - b.x),
  height: Math.abs(a.y - b.y),
})

export const drawn = (json: MissionJson, level: number, tool: Tool, a: Point, b: Point, options: Options): Outcome | null => {
  const shape = rectangle(a, b)
  const flat = !shape.width || !shape.height
  const line = { from: [a.x, a.y], to: [b.x, b.y] }
  if (!shape.width && !shape.height) return null
  switch (tool) {
    case 'room':
      return flat ? null : add(json, level, 'rooms', { name: `room ${json.levels[level]!.rooms.length + 1}`, shape, floor: 'concrete' })
    case 'floor':
      return flat || !level ? null : add(json, level, 'floors', shape)
    case 'surface':
      return flat ? null : add(json, level, 'surfaces', { kind: options.surface, shape })
    case 'extraction':
      return flat ? null : add(json, level, 'extraction', { level, shape })
    case 'wall':
      return add(json, level, 'walls', line)
    case 'fence':
      return add(json, level, 'fences', line)
    case 'door':
      return add(json, level, 'doors', line)
    case 'restricted':
      return flat ? null : add(json, level, 'restricted', { level, shape })
    case 'reach':
      return flat ? null : add(json, level, 'objectives', { ...GOAL, kind: 'reach', level, shape })
    case 'climb':
    case 'ladder':
    case 'stairs':
      return add(json, level, 'links', { kind: tool, from: { level, ...a }, to: { level: level + 1, ...b } })
    default:
      return null
  }
}

export const placed = (
  json: MissionJson,
  level: number,
  tool: Tool,
  at: Point,
  options: Options,
  selection: Selection | null,
): Outcome | null => {
  const spot = { level, ...at }
  if (tool === 'furniture') return add(json, level, 'furniture', { model: options.model, ...at, turn: options.turn })
  if (tool === 'take') return add(json, level, 'objectives', { ...GOAL, kind: 'take', item: options.item, at: spot })
  if (tool === 'destroy') {
    return add(json, level, 'objectives', { ...GOAL, kind: 'destroy', target: { ...spot, model: options.model, turn: options.turn } })
  }
  if (tool === 'alarm') return add(json, level, 'alarms', spot)
  if (tool === 'reinforcements') return add(json, level, 'reinforcements', { count: 3, ...json.reinforcements, entry: spot })
  if (tool === 'guard') {
    // With a guard already selected, each click adds a stop to their patrol.
    const guard = selection?.list === 'guards' ? elementAt(json, level, selection) : null
    if (!guard) return add(json, level, 'guards', { kind: options.guard, patrol: [{ ...spot, wait: 0 }], followers: 0 })
    return { json: replace(json, level, selection!, { ...guard, patrol: [...guard.patrol, { ...spot, wait: 0 }] }), selection }
  }
  if (tool === 'start') {
    const missing = SPECIALISTS.find((kind: SpecialistKind) => !json.team.some(({ specialist }) => specialist === kind))
    return missing ? add(json, level, 'team', { specialist: missing, start: spot }) : null
  }
  return null
}
