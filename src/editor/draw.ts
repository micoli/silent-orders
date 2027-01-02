import { radians } from '../shared/geometry/angle'
import type { Point } from '../shared/geometry/polygon'
import { CATALOG } from '../shared/mission/catalog'
import { footprintOf, type Mission } from '../shared/mission/compile'
import type { CameraJson, FurnitureJson, MissionJson, Stop } from '../shared/mission/schema'
import { visibleStretches } from '../shared/space/stretches'
import type { Passer } from '../shared/world/crowd'
import { coneOf, type Guard, guardEye } from '../shared/world/guard'
import { HEAT_CELL } from '../shared/world/patrols'
import { CHEST } from '../shared/world/rules'
import { type Element, elementsOf, hasPatrol, isShown, type ListName, pointsIn, type Selection, same } from './elements'
import { isOfTool, type Tool } from './tools'
import type { View } from './view'

export const SURFACE_COLORS: Record<string, string> = {
  grass: '#7d925f',
  dirt: '#94805f',
  sand: '#d3c092',
  snow: '#e4ebef',
  road: '#6a6c6e',
  concrete: '#aeaaa0',
  wood: '#b48d5f',
  tile: '#cdd0ca',
  carpet: '#8e504c',
  metal: '#8f959b',
  regolith: '#a9765a',
  deck: '#6e7884',
  water: '#4f86a6',
  space: '#141a2b',
}
export const SPECIALIST_COLORS: Record<string, string> = { infiltrator: '#2f6b46', marksman: '#6b6a2f', sapper: '#c46a28', diver: '#28527a', spy: '#5c3d28', technician: '#2f6f9a', handler: '#7a2f55' } // biome-ignore format: a list
const GROUP_COLORS: Record<string, string> = { containers: '#a0733f', office: '#8d6a9a', military: '#5f6b3a', vehicles: '#46566b', industry: '#99702f', outdoors: '#3f7a45', space: '#3f7f8f' } // biome-ignore format: a list

export interface Picture {
  json: MissionJson
  mission: Mission | null
  level: number
  view: View
  selections: Selection[]
  tool: Tool
  ghost: { a: Point; b: Point; box: boolean } | null
  guards: Guard[]
  passers: Passer[]
  heat: Float32Array | null
}

const LINK_COLORS: Record<string, string> = { stairs: '#d9a441', ladder: '#b5651d', climb: '#3f9a45', airlock: '#2a9d9d' }

type Pen = CanvasRenderingContext2D

const trace = (pen: Pen, points: Point[], closed: boolean) => {
  pen.beginPath()
  points.forEach(({ x, y }, i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)))
  if (closed) pen.closePath()
}
const line = (pen: Pen, points: Point[], color: string, width: number, dash: number[] = []) => {
  trace(pen, points, false)
  pen.strokeStyle = color
  pen.lineWidth = width
  pen.setLineDash(dash)
  pen.stroke()
  pen.setLineDash([])
}
const area = (pen: Pen, points: Point[], fill: string, stroke?: string, width = 0.08) => {
  trace(pen, points, true)
  pen.fillStyle = fill
  pen.fill()
  if (!stroke) return
  pen.strokeStyle = stroke
  pen.lineWidth = width
  pen.stroke()
}
const dot = (pen: Pen, { x, y }: Point, radius: number, fill: string, stroke = '#1c1f1a') => {
  pen.beginPath()
  pen.arc(x, y, radius, 0, Math.PI * 2)
  pen.fillStyle = fill
  pen.fill()
  pen.strokeStyle = stroke
  pen.lineWidth = 0.06
  pen.stroke()
}
const label = (pen: Pen, text: string, { x, y }: Point, size = 0.55, color = '#1c1f1a') => {
  pen.font = `600 ${size}px system-ui, sans-serif`
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.fillStyle = color
  pen.fillText(text, x, y)
}
const middle = (points: Point[]): Point => ({
  x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
  y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
})
const arrow = (pen: Pen, { x, y }: Point, angle: number, length: number, color: string) =>
  line(
    pen,
    [
      { x, y },
      { x: x + Math.cos(angle) * length, y: y + Math.sin(angle) * length },
    ],
    color,
    0.1,
  )

const drawFurniture = (pen: Pen, piece: FurnitureJson) => {
  const model = CATALOG.get(piece.model)
  if (!model) return dot(pen, piece, 0.4, '#ff00aa')
  const points = footprintOf(piece)
  area(pen, points, `${GROUP_COLORS[model.group]}${model.cover > 1.3 ? 'ff' : model.solid ? 'b0' : '50'}`, '#22261f', 0.05)
  // The front of the model.
  const [from, to] = [points[(piece.turn + 3) % 4]!, points[(piece.turn + 2) % 4]!]
  line(pen, [from, to], '#f5e9c8', 0.08)
  if (Math.max(model.width, model.depth) >= 1.5) label(pen, piece.model, piece, 0.3, '#ffffff')
}

const GUARD_COLORS = { officer: '#d23c2a', sentry: '#7a4fc0', patroller: '#2d58c4' }
const VEHICLE_COLOR = '#1f7a6b'
const MACHINE_COLOR = '#b0489a'
const CROWD_COLOR = '#c98a4b'

const drawPatrol = (pen: Pen, stops: Stop[], color: string, name: string, level: number, selected: boolean) => {
  if (stops.length > 1) line(pen, [...stops, stops[0]!], `${color}${selected ? 'ff' : '90'}`, selected ? 0.12 : 0.07, [0.3, 0.2])
  stops.forEach((stop: Stop, i) => {
    if (stop.level !== level) return
    dot(pen, stop, i ? 0.22 : 0.36, color, selected ? '#ffffff' : '#1c1f1a')
    if (stop.facing !== undefined) arrow(pen, stop, radians(stop.facing), 0.9, color)
    if (!i && name) label(pen, name, stop, 0.4, '#ffffff')
    if (i && selected) label(pen, `${i + 1}`, stop, 0.32, '#ffffff')
  })
}

const drawCamera = (pen: Pen, camera: CameraJson) => {
  const { facing, sweep } = camera
  dot(pen, camera, 0.3, MACHINE_COLOR)
  for (const side of sweep ? [-0.5, 0.5] : [0]) arrow(pen, camera, radians(facing + side * sweep), 1.2, MACHINE_COLOR)
}

const PAINT: Record<ListName, (pen: Pen, element: Element, points: Point[], level: number, selected: boolean) => void> = {
  floors: (pen, _, points) => area(pen, points, '#aeaaa0', '#6d695f'),
  surfaces: (pen, { kind }, points) => area(pen, points, SURFACE_COLORS[kind]!),
  rooms: (pen, { name, floor }, points) => {
    area(pen, points, SURFACE_COLORS[floor]!, '#3a3b36', 0.2)
    label(pen, name, middle(points), 0.6, '#00000080')
  },
  walls: (pen, _, points) => line(pen, points, '#3a3b36', 0.22),
  fences: (pen, _, points) => line(pen, points, '#3a3b36', 0.1, [0.35, 0.15]),
  doors: (pen, { locked }, points) => line(pen, points, locked ? '#c8402e' : '#f0c04a', 0.26),
  furniture: (pen, element) => drawFurniture(pen, element),
  extraction: (pen, _, points) => {
    area(pen, points, '#5fb3d980', '#2c7ea3')
    label(pen, 'exit', middle(points))
  },
  links: (pen, { kind, from }, points, level) => {
    line(pen, points, LINK_COLORS[kind]!, kind === 'stairs' ? 0.7 : 0.35, kind === 'stairs' ? [0.2, 0.08] : [0.1, 0.1])
    label(pen, kind === 'airlock' ? '◎' : from.level === level ? '▲' : '▼', middle(points), 0.5)
  },
  panels: (pen, _, points) => line(pen, points, '#ff8a1e', 0.34, [0.45, 0.15]),
  airStations: (pen, _, [at]) => {
    dot(pen, at!, 0.4, '#35c4e0')
    label(pen, 'O₂', at!, 0.4)
  },
  alarms: (pen, _, [at]) => {
    dot(pen, at!, 0.35, '#e0301e')
    label(pen, '!', at!, 0.5, '#ffffff')
  },
  reinforcements: (pen, { count }, [at]) => {
    dot(pen, at!, 0.4, '#e08a1e')
    label(pen, `${count}`, at!, 0.45, '#ffffff')
  },
  objectives: (pen, objective, points) => {
    if (objective.kind === 'reach' || objective.kind === 'escort') area(pen, points, '#d9a44150', '#d9a441')
    else if (objective.kind === 'destroy') {
      if (CATALOG.has(objective.target.model)) area(pen, footprintOf(objective.target), '#c8402e90', '#c8402e')
    } else if (points[0]) dot(pen, points[0], 0.35, '#d9a441')
    if (points[0]) label(pen, objective.optional ? '☆' : '★', middle(points), 0.6)
  },
  restricted: (pen, _, points) => {
    area(pen, points, '#c8402e28')
    line(pen, [...points, points[0]!], '#c8402e', 0.12, [0.4, 0.25])
  },
  wards: (pen, { members, tied }, _, level) => {
    for (const member of members) {
      if (member.level !== level) continue
      dot(pen, member, 0.34, '#7fb0ff', tied ? '#e08a2e' : '#ffffff')
    }
  },
  team: (pen, { specialist }, [at]) => {
    dot(pen, at!, 0.38, SPECIALIST_COLORS[specialist]!, '#ffffff')
    label(pen, specialist[0].toUpperCase(), at!, 0.45, '#ffffff')
  },
  guards: (pen, { patrol, kind, followers }, _, level, selected) =>
    drawPatrol(pen, patrol, GUARD_COLORS[kind as keyof typeof GUARD_COLORS], followers ? `+${followers}` : '', level, selected),
  vehicles: (pen, { patrol, crew }, _, level, selected) => drawPatrol(pen, patrol, VEHICLE_COLOR, `${crew.length}`, level, selected),
  drones: (pen, { patrol }, _, level, selected) => drawPatrol(pen, patrol, MACHINE_COLOR, 'D', level, selected),
  cameras: (pen, camera) => drawCamera(pen, camera),
  crowds: (pen, { route, members }, _, level, selected) => drawPatrol(pen, route, CROWD_COLOR, `×${members}`, level, selected),
}
const ORDER: ListName[] = ['floors', 'surfaces', 'rooms', 'extraction', 'restricted', 'links', 'furniture', 'fences', 'walls', 'doors', 'panels', 'reinforcements', 'airStations', 'alarms', 'objectives', 'vehicles', 'drones', 'cameras', 'crowds', 'guards', 'wards', 'team'] // biome-ignore format: a list

// Rooms of the same colour share their air; the smallest ones are painted last, over the rooms around them.
const drawCompartments = (pen: Pen, mission: Mission, level: number) => {
  for (const room of [...(mission.airRooms ?? [])].reverse()) {
    if (room.level !== level || room.compartment === null) continue
    area(pen, room.points, `hsla(${(room.compartment * 137) % 360}, 75%, 55%, 0.3)`)
  }
}

const drawGrid = (pen: Pen, { json: { width, height }, view }: Picture) => {
  pen.lineWidth = 1 / view.zoom
  for (let x = 0; x <= width; x++) line(pen, [{ x, y: 0 }, { x, y: height }], x % 5 ? '#00000012' : '#00000030', 1 / view.zoom) // biome-ignore format: a line
  for (let y = 0; y <= height; y++) line(pen, [{ x: 0, y }, { x: width, y }], y % 5 ? '#00000012' : '#00000030', 1 / view.zoom) // biome-ignore format: a line
}

const drawHeat = (pen: Pen, heat: Float32Array, width: number) => {
  const columns = width / HEAT_CELL
  heat.forEach((share, i) => {
    if (share <= 0) return
    pen.fillStyle = `hsla(${Math.round(60 - share * 60)}, 95%, 50%, ${0.18 + share * 0.5})`
    pen.fillRect((i % columns) * HEAT_CELL, Math.floor(i / columns) * HEAT_CELL, HEAT_CELL, HEAT_CELL)
  })
}

const DIMMED = 0.5

const CONE_RAYS = 24

const drawWatch = (pen: Pen, mission: Mission, guard: Guard, level: number) => {
  const { near, far, degrees } = coneOf(guard)
  const wedge = radians(degrees) / CONE_RAYS
  for (let i = 0; i < CONE_RAYS; i++) {
    const angle = guard.facing + (i + 0.5 - CONE_RAYS / 2) * wedge
    for (const [from, to] of visibleStretches(mission, guardEye(guard), angle, level, CHEST.standing, far)) {
      for (const [start, end, color] of [
        [from, Math.min(to, near), '#ff503c70'],
        [Math.max(from, near), to, '#f0c04a60'],
      ] as const) {
        // biome-ignore format: zones
        if (end <= start) continue
        pen.beginPath()
        pen.arc(guard.x, guard.y, start, angle - wedge / 2, angle + wedge / 2)
        pen.arc(guard.x, guard.y, end, angle + wedge / 2, angle - wedge / 2, true)
        pen.closePath()
        pen.fillStyle = color
        pen.fill()
      }
    }
  }
  if (guard.level !== level) return
  dot(pen, guard, 0.32, guard.machine ? MACHINE_COLOR : guard.kind === 'officer' ? '#d23c2a' : '#1d2f6b', '#ffffff')
  arrow(pen, guard, guard.facing, 0.6, '#ffffff')
}

export const draw = (canvas: HTMLCanvasElement, picture: Picture): void => {
  const { json, mission, level, view, selections, tool, ghost, guards, passers, heat } = picture
  const pen = canvas.getContext('2d')!
  const ratio = devicePixelRatio
  pen.setTransform(1, 0, 0, 1, 0, 0)
  pen.fillStyle = '#20241f'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.setTransform(view.zoom * ratio, 0, 0, view.zoom * ratio, view.x * ratio, view.y * ratio)
  pen.lineJoin = 'round'

  pen.fillStyle = level ? '#4d5249' : SURFACE_COLORS[json.ground]!
  pen.fillRect(0, 0, json.width, json.height)
  if (level) {
    // The level below, as a guide.
    pen.globalAlpha = 0.25
    for (const list of ['surfaces', 'rooms', 'walls', 'fences'] as const) {
      for (const element of elementsOf(json, level - 1, list)) PAINT[list](pen, element, pointsIn(list, element), level - 1, false)
    }
    pen.globalAlpha = 1
  }
  for (const list of ORDER) {
    elementsOf(json, level, list).forEach((element, index) => {
      if (!isShown(list, element, level)) return
      pen.globalAlpha = isOfTool(tool, list, element) ? 1 : DIMMED
      PAINT[list](pen, element, pointsIn(list, element), level, selections.some((each) => same(each, { list, index }))) // biome-ignore format: a call
    })
  }
  pen.globalAlpha = 1
  if (mission) drawCompartments(pen, mission, level)
  drawGrid(pen, picture)
  if (heat) drawHeat(pen, heat, json.width)
  pen.globalAlpha = tool === 'select' || tool === 'guard' ? 1 : DIMMED
  if (mission) for (const guard of guards) drawWatch(pen, mission, guard, level)
  pen.globalAlpha = tool === 'select' || tool === 'crowd' ? 1 : DIMMED
  for (const passer of passers) if (passer.level === level) dot(pen, passer, 0.28, CROWD_COLOR, '#1c1f1a')
  pen.globalAlpha = 1

  for (const { list, index } of selections) {
    const element = elementsOf(json, level, list)[index]
    if (!element) continue
    const points = list === 'furniture' && CATALOG.has(element.model) ? footprintOf(element) : pointsIn(list, element)
    if (points.length > 1 && !hasPatrol(list))
      line(pen, points.length > 2 ? [...points, points[0]!] : points, '#ffffff', 0.12, [0.25, 0.15])
    for (const { x, y } of pointsIn(list, element)) {
      pen.fillStyle = '#ffffff'
      pen.fillRect(x - 0.13, y - 0.13, 0.26, 0.26)
    }
  }
  if (!ghost) return
  const { a, b, box } = ghost
  const corners = [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }]
  if (box) area(pen, corners, '#ffffff30', '#ffffff')
  else line(pen, [a, b], '#ffffff', 0.15)
  label(
    pen,
    box ? `${Math.abs(a.x - b.x)} × ${Math.abs(a.y - b.y)}` : Math.hypot(a.x - b.x, a.y - b.y).toFixed(1),
    middle([a, b]),
    0.6,
    '#ffffff',
  )
}
