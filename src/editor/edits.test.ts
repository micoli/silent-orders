import { describe, expect, it } from 'vitest'
import { formatMission } from '../shared/mission/format'
import { TRAINING_YARD } from '../shared/mission/missions'
import { missionSchema } from '../shared/mission/schema'
import { add, addLevel, copy, move, paste, remove } from './edits'
import { elementAt, elementsOf, pick, pickWithin, type Selection } from './elements'
import { drawn, type Options, placed } from './tools'

const yard = TRAINING_YARD
const options: Options = { model: 'crate', turn: 1, surface: 'road', guard: 'sentry', vehicle: 'jeep', item: 'documents' }
const room: Selection = { list: 'rooms', index: 0 }

describe('editing a mission', () => {
  it('moves whole elements, then only one of their points', () => {
    const moved = move(yard, 0, [room, { list: 'guards', index: 0 }], 1, 2)
    expect(elementAt(moved, 0, room).shape).toMatchObject({ x: 15, y: 8, width: 7, height: 8 })
    expect(moved.guards[0]!.patrol[0]).toMatchObject({ x: 12.5, y: 13 })
    const reshaped = move(yard, 0, [room], -2, 1, 0)
    expect(elementAt(reshaped, 0, room).shape).toMatchObject({ x: 12, y: 7, width: 9, height: 7 })
  })

  it('removes several elements at once, but never the extraction', () => {
    const { furniture } = yard.levels[0]!
    const left = remove(yard, 0, [
      { list: 'furniture', index: 0 },
      { list: 'furniture', index: 2 },
      { list: 'extraction', index: 0 },
    ])
    expect(left.levels[0]!.furniture).toEqual(furniture.filter((_, i) => i !== 0 && i !== 2))
    expect(left.extraction).toEqual(yard.extraction)
  })

  it('pastes what was copied next to it, on another level too', () => {
    const copied = copy(yard, 0, [{ list: 'furniture', index: 0 }])
    const { json, selections } = paste(yard, 1, copied)
    const [first] = yard.levels[0]!.furniture
    expect(elementAt(json, 1, selections[0]!)).toMatchObject({ model: first!.model, x: first!.x + 1, y: first!.y + 1 })
  })

  it('draws, places and extends a patrol', () => {
    const wall = drawn(yard, 0, 'wall', { x: 1, y: 2 }, { x: 5, y: 2 }, options)!
    expect(elementsOf(wall.json, 0, 'walls').at(-1)).toEqual({ from: [1, 2], to: [5, 2] })
    expect(drawn(yard, 0, 'room', { x: 1, y: 2 }, { x: 5, y: 2 }, options)).toBeNull()
    const guard = placed(yard, 0, 'guard', { x: 3, y: 3 }, options, null)!
    const longer = placed(guard.json, 0, 'guard', { x: 6, y: 3 }, options, guard.selection)!
    expect(longer.json.guards.at(-1)!.patrol).toHaveLength(2)
  })

  it('picks what is on top, and everything inside a box', () => {
    expect(pick(yard, 0, yard.team[0]!.start)).toEqual({ list: 'team', index: 0 })
    expect(pickWithin(yard, 0, { x: 2, y: 19 }, { x: 5, y: 22 })).toHaveLength(yard.team.length)
  })

  it('stops at three levels', () => {
    expect(addLevel(addLevel(addLevel(yard))).levels).toHaveLength(3)
  })

  it('writes a file that reads back the same', () => {
    const { json } = add(yard, 0, 'alarms', { level: 0, x: 3, y: 3 })
    expect(missionSchema.parse(JSON.parse(formatMission(json)))).toEqual(json)
  })
})
