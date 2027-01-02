import type { Point } from '../shared/geometry/polygon'
import type { ItemName } from '../shared/mission/catalog'
import type { GuardKind, MissionJson, SpecialistKind, SurfaceKind } from '../shared/mission/schema'
import { LINKS, MAX_WARDS, SPECIALISTS, SURFACES } from '../shared/mission/schema'
import { VEHICLES } from '../shared/mission/vehicles'
import { vehiclesFor } from './availability'
import { add, replace } from './edits'
import { type Element, elementAt, type ListName, type Selection } from './elements'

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
  camera: { label: 'Camera', key: 'o', icon: '📹' },
  vehicle: { label: 'Vehicle', key: 'j', icon: '🚙' },
  drone: { label: 'Drone', key: 'y', icon: '🛸' },
  crowd: { label: 'Crowd', key: ';', icon: '👥' },
  alarm: { label: 'Alarm', key: 'a', icon: '🚨' },
  reinforcements: { label: 'Reinforcements', key: 'n', icon: '🚚' },
  start: { label: 'Specialist', key: 't', icon: '🥷' },
  take: { label: 'Take', key: 'k', icon: '💼' },
  destroy: { label: 'Destroy', key: 'b', icon: '💥' },
  reach: { label: 'Reach', key: 'h', icon: '📍' },
  ward: { label: 'Ward', key: ',', icon: '🧍' },
  escort: { label: 'Escort to', key: '.', icon: '🛟' },
  restricted: { label: 'Restricted', key: 'c', icon: '⛔' },
  climb: { label: 'Climb', key: 'i', icon: '🌿' },
  extraction: { label: 'Extraction', key: 'x', icon: '🏁' },
  airlock: { label: 'Airlock', key: 'z', icon: '◎' },
  panel: { label: 'Hull panel', key: 'p', icon: '▰' },
  airStation: { label: 'Air station', key: 'q', icon: '🫧' },
} as const

export type Tool = keyof typeof TOOLS

export interface Options {
  model: string
  turn: number
  surface: SurfaceKind
  guard: GuardKind
  vehicle: string
  item: ItemName
}

export const hasVacuum = ({ era, airless }: MissionJson): boolean => era === '2350' && !!airless

export const isOffered = (tool: Tool, json: MissionJson): boolean => {
  if (tool === 'airlock' || tool === 'panel' || tool === 'airStation') return hasVacuum(json)
  if (tool === 'ward') return !hasVacuum(json)
  if (tool === 'escort') return !!json.wards?.length
  if (tool === 'vehicle') return vehiclesFor(json.era).length > 0
  if (tool === 'camera') return json.era !== '1943'
  if (tool === 'drone') return json.era === '2020s' || json.era === '2350'
  return true
}

const LIST_OF: Record<Exclude<Tool, 'select'>, ListName> = {
  room: 'rooms',
  floor: 'floors',
  surface: 'surfaces',
  wall: 'walls',
  fence: 'fences',
  door: 'doors',
  furniture: 'furniture',
  ladder: 'links',
  stairs: 'links',
  climb: 'links',
  airlock: 'links',
  guard: 'guards',
  camera: 'cameras',
  vehicle: 'vehicles',
  drone: 'drones',
  crowd: 'crowds',
  alarm: 'alarms',
  reinforcements: 'reinforcements',
  start: 'team',
  take: 'objectives',
  destroy: 'objectives',
  reach: 'objectives',
  escort: 'objectives',
  ward: 'wards',
  restricted: 'restricted',
  extraction: 'extraction',
  panel: 'panels',
  airStation: 'airStations',
}

// Whether an element is of the kind a tool draws; with the selection tool, all of them are.
export const isOfTool = (tool: Tool, list: ListName, element: Element): boolean => {
  if (tool === 'select') return true
  if (LIST_OF[tool] !== list) return false
  return (list !== 'links' && list !== 'objectives') || element.kind === tool
}

const OF_2350: SurfaceKind[] = ['regolith', 'deck']

// Open space is painted over the ground, never the ground or a floor itself.
export const floorsFor = ({ era }: MissionJson): readonly SurfaceKind[] =>
  SURFACES.filter((surface) => surface !== 'space' && (era === '2350' || !OF_2350.includes(surface)))
export const surfacesFor = (json: MissionJson): readonly SurfaceKind[] =>
  hasVacuum(json) ? [...floorsFor(json), 'space'] : floorsFor(json)
export const linksFor = (json: MissionJson) => (hasVacuum(json) ? LINKS : LINKS.filter((link) => link !== 'airlock'))

const GOAL = { name: { fr: 'Objectif', en: 'Objective' }, optional: false }

// Drawn by dragging from a corner or an end to the other; the others are placed with a click.
export const isDragged = (tool: Tool) =>
  [
    'room',
    'floor',
    'surface',
    'extraction',
    'wall',
    'fence',
    'door',
    'panel',
    'airlock',
    'ladder',
    'stairs',
    'climb',
    'reach',
    'escort',
    'restricted',
  ].includes(tool)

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
    case 'panel':
      return add(json, level, 'panels', { level, ...line })
    case 'airlock':
      return add(json, level, 'links', { kind: tool, from: { level, ...a }, to: { level, ...b } })
    case 'restricted':
      return flat ? null : add(json, level, 'restricted', { level, shape })
    case 'reach':
      return flat ? null : add(json, level, 'objectives', { ...GOAL, kind: 'reach', level, shape })
    case 'escort': {
      if (flat || !json.wards?.length) return null
      // The first group nobody escorts yet.
      const free = json.wards.findIndex((_, group) => !json.objectives.some((each) => each.kind === 'escort' && each.group === group))
      return add(json, level, 'objectives', { ...GOAL, kind: 'escort', group: Math.max(0, free), level, shape })
    }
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
  if (tool === 'airStation') return add(json, level, 'airStations', spot)
  if (tool === 'reinforcements') return add(json, level, 'reinforcements', { count: 3, ...json.reinforcements, entry: spot })
  if (tool === 'camera') return add(json, level, 'cameras', { ...spot, facing: 90, sweep: 90 })
  if (tool === 'guard' || tool === 'vehicle' || tool === 'drone') {
    // With one already selected, each click adds a stop to its patrol.
    const list = `${tool}s` as const
    const known = selection?.list === list ? elementAt(json, level, selection) : null
    if (known) return { json: replace(json, level, selection!, { ...known, patrol: [...known.patrol, { ...spot, wait: 0 }] }), selection }
    const patrol = [{ ...spot, wait: 0 }]
    if (tool === 'guard') return add(json, level, list, { kind: options.guard, patrol, followers: 0 })
    if (tool === 'drone') return add(json, level, list, { patrol })
    const crew = [0, 90].map((facing) => ({ kind: 'patroller', facing })).slice(0, VEHICLES[options.vehicle]!.seats.length)
    return add(json, level, list, { model: options.vehicle, patrol, crew })
  }
  if (tool === 'crowd') {
    const known = selection?.list === 'crowds' ? elementAt(json, level, selection) : null
    if (known) return { json: replace(json, level, selection!, { ...known, route: [...known.route, { ...spot, wait: 0 }] }), selection }
    // A route needs two stops: the second one is there to be dragged.
    const route = [spot, { ...spot, x: spot.x > 8 ? spot.x - 8 : spot.x + 8 }].map((each) => ({ ...each, wait: 0 }))
    return add(json, level, 'crowds', { route, members: 8, gap: 1.2 })
  }
  if (tool === 'ward') {
    // With a group already selected, each click adds someone to it.
    const known = selection?.list === 'wards' ? elementAt(json, level, selection) : null
    if (!known)
      return add(json, level, 'wards', {
        name: { fr: 'Otages', en: 'Hostages' },
        look: 'captive',
        voice: 'man',
        tied: false,
        members: [spot],
      })
    if (known.members.length >= MAX_WARDS) return null
    return { json: replace(json, level, selection!, { ...known, members: [...known.members, spot] }), selection }
  }
  if (tool === 'start') {
    const missing = SPECIALISTS.find((kind: SpecialistKind) => !json.team.some(({ specialist }) => specialist === kind))
    return missing ? add(json, level, 'team', { specialist: missing, start: spot }) : null
  }
  return null
}
