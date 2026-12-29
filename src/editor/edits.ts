import type { Point } from '../shared/geometry/polygon'
import type { MissionJson } from '../shared/mission/schema'
import { VEHICLES } from '../shared/mission/vehicles'
import { type Element, elementAt, elementsOf, LISTS, type ListName, mapPoints, type Selection, withElements } from './elements'

const round = (value: number) => Math.round(value * 100) / 100

export const snap = (value: number, step: number) => round(Math.round(value / step) * step)
export const snapped = ({ x, y }: Point, step: number): Point => ({ x: snap(x, step), y: snap(y, step) })

export const replace = (json: MissionJson, level: number, { list, index }: Selection, element: Element): MissionJson =>
  withElements(
    json,
    level,
    list,
    elementsOf(json, level, list).map((each, i) => (i === index ? element : each)),
  )

export const add = (json: MissionJson, level: number, list: ListName, element: Element): { json: MissionJson; selection: Selection } => {
  const elements = [...elementsOf(json, level, list), element]
  const single = list === 'extraction' || list === 'reinforcements'
  return {
    json: withElements(json, level, list, single ? [element] : elements),
    selection: { list, index: single ? 0 : elements.length - 1 },
  }
}

export const move = (json: MissionJson, level: number, selections: Selection[], dx: number, dy: number, part?: number): MissionJson =>
  selections.reduce((current, selection) => {
    const element = elementAt(current, level, selection)
    if (!element) return current
    const moved = mapPoints(selection.list, element, ([x, y], i) =>
      part === undefined || i === part ? [round(x + dx), round(y + dy)] : [x, y],
    )
    return replace(current, level, selection, moved)
  }, json)

// The objectives of a removed group go with it, and those of the next ones follow their group.
const withoutGroups = (json: MissionJson, gone: Set<number>): MissionJson => ({
  ...json,
  objectives: json.objectives.flatMap((objective): MissionJson['objectives'] => {
    if (objective.kind !== 'escort') return [objective]
    if (gone.has(objective.group)) return []
    return [{ ...objective, group: objective.group - [...gone].filter((group) => group < objective.group).length }]
  }),
})

// The extraction and the last member of the team stay: no mission goes without.
export const remove = (json: MissionJson, level: number, selections: Selection[]): MissionJson =>
  LISTS.reduce((current, list) => {
    const gone = new Set(selections.filter((each) => each.list === list).map(({ index }) => index))
    if (!gone.size || list === 'extraction') return current
    const kept = elementsOf(current, level, list).filter((_, i) => !gone.has(i))
    if (list === 'team' && !kept.length) return current
    const next = withElements(current, level, list, kept)
    return list === 'wards' ? withoutGroups(next, gone) : next
  }, json)

export interface Copied {
  list: ListName
  element: Element
}

export const copy = (json: MissionJson, level: number, selections: Selection[]): Copied[] =>
  selections
    .filter(({ list }) => !['extraction', 'reinforcements', 'team'].includes(list))
    .map((selection) => ({ list: selection.list, element: structuredClone(elementAt(json, level, selection)) }))

const SHIFT = 1

export const paste = (json: MissionJson, level: number, copied: Copied[]): { json: MissionJson; selections: Selection[] } =>
  copied.reduce<{ json: MissionJson; selections: Selection[] }>(
    (current, { list, element }) => {
      const shifted = mapPoints(list, element, ([x, y]) => [round(x + SHIFT), round(y + SHIFT)])
      const added = add(current.json, level, list, shifted)
      return { json: added.json, selections: current.selections.concat(added.selection) }
    },
    { json, selections: [] },
  )

export const addLevel = (json: MissionJson): MissionJson =>
  json.levels.length >= 3
    ? json
    : { ...json, levels: [...json.levels, { floors: [], rooms: [], surfaces: [], walls: [], fences: [], doors: [], furniture: [] }] }

// What only an airless mission of 2350 may hold.
const withoutVacuum = ({ airless, air, ...json }: MissionJson): MissionJson => ({
  ...json,
  airStations: [],
  panels: [],
  links: json.links.filter(({ kind }) => kind !== 'airlock'),
  levels: json.levels.map((level) => ({ ...level, surfaces: level.surfaces.filter(({ kind }) => kind !== 'space') })),
})

export const withAirless = (json: MissionJson, airless: boolean): MissionJson => (airless ? { ...json, airless } : withoutVacuum(json))

export const withEra = (json: MissionJson, era: MissionJson['era']): MissionJson => {
  if (era === '2350') {
    const vehicles = json.vehicles.filter(({ model }) => VEHICLES[model]?.eras.includes(era))
    return { ...json, era, faction: json.faction ?? 'alliance', vehicles }
  }
  if (json.era !== '2350') return { ...json, era }
  const { faction, ...rest } = withoutVacuum(json)
  return { ...rest, era }
}
