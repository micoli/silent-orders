import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { lighten } from '../net/lighten'
import { airlocksOf } from '../shared/mission/compile'
import { TICK_SECONDS } from '../shared/world/rules'
import { World } from '../shared/world/world'
import { at, worldOf } from '../shared/world/world.fixture'
import { airlockTransform, type Occupancy, occupancyOf, showAirlock } from './airlocks'

const airless = () =>
  worldOf({
    era: '2350',
    faction: 'tharsis',
    airless: true,
    team: [
      { specialist: 'infiltrator', start: at(6.5, 7) },
      { specialist: 'spy', start: at(2, 20) },
    ],
    levels: [{ rooms: [{ name: 'post', shape: { x: 8, y: 4, width: 6, height: 8 } }] }],
    links: [{ kind: 'airlock', from: at(7, 7), to: at(9, 7) }],
  })

describe('an airlock as drawn', () => {
  it('is free, then cycles from one hatch to the other, for guests too', () => {
    const world = airless()
    const guest = new World(world.mission)
    const seen: Occupancy[] = []
    const seenByGuest: Occupancy[] = []
    const link = airlocksOf(world.mission)[0]!
    world.walkTo('infiltrator', at(11, 7))
    for (let i = 0; i < 8 / TICK_SECONDS; i++) {
      world.step(TICK_SECONDS)
      guest.adopt(lighten(world.save()))
      for (const [list, state] of [
        [seen, occupancyOf(world, link)],
        [seenByGuest, occupancyOf(guest, link)],
      ] as const) {
        if (list.at(-1) !== state) list.push(state)
      }
    }
    expect(seen).toEqual(['empty', 'from', 'middle', 'to', 'empty'])
    expect(seenByGuest).toEqual(seen)
  })

  it('tells its states apart by its shape', () => {
    const [front, back, bar, beacon] = [new THREE.Object3D(), new THREE.Object3D(), new THREE.Object3D(), new THREE.Object3D()]
    const parts = { front, back, bar, beacon }
    const look = (locked: boolean, occupancy: Occupancy) => {
      showAirlock(parts, locked, occupancy)
      return [front.position.y < 0, back.position.y < 0, bar.visible, beacon.visible]
    }
    expect(look(false, 'empty')).toEqual([false, false, false, false])
    expect(look(true, 'empty')).toEqual([false, false, true, false])
    expect(look(false, 'middle')).toEqual([false, false, false, true])
    expect(look(false, 'from')).toEqual([false, true, false, true])
    expect(look(false, 'to')).toEqual([true, false, false, true])
  })

  it('turns its front hatch towards the far end', () => {
    const { x, z, turn, stretch } = airlockTransform(airlocksOf(airless().mission)[0]!)
    const front = new THREE.Vector3(0, 0, stretch).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn)
    expect([x + front.x, z + front.z].map(Math.round)).toEqual([9, 7])
  })
})
