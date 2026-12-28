import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { insidePolygon } from '../shared/geometry/polygon'
import { compile, withBreach } from '../shared/mission/compile'
import json from '../shared/mission/drafts/deimos-yard.json'
import { missionOf } from '../shared/mission/mission.fixture'
import { missionSchema } from '../shared/mission/schema'
import { breachedRooms, chill } from './coldRooms'
import { LIGHTING, lightingOf } from './lighting'
import { isOrbital, STAR_MARGIN, starsOf } from './orbit'

const AIRLESS = { era: '2350', faction: 'tharsis', airless: true }
const yard = () => compile(missionSchema.parse(json))

describe('a mission in orbit', () => {
  it('is told from its deck or its open space, and needs no air around', () => {
    expect(isOrbital(yard())).toBe(true)
    expect(isOrbital(missionOf({ ...AIRLESS, ground: 'deck' }))).toBe(true)
    const space = [{ surfaces: [{ kind: 'space', shape: { x: 0, y: 0, width: 16, height: 3 } }] }]
    expect(isOrbital(missionOf({ ...AIRLESS, ground: 'metal', levels: space }))).toBe(true)
    expect(isOrbital(missionOf({ ...AIRLESS, ground: 'regolith' }))).toBe(false)
    expect(isOrbital(missionOf({ era: '2350', faction: 'tharsis', ground: 'deck' }))).toBe(false)
  })

  it('has stars around the map and in open space only, the same for every player', () => {
    const mission = yard()
    const { positions } = starsOf(mission)
    expect(starsOf(yard()).positions).toEqual(positions)
    let within = 0
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y] = [positions[i]!, positions[i + 2]!]
      expect(x).toBeGreaterThan(-STAR_MARGIN - 1)
      if (x < 0 || y < 0 || x > mission.width || y > mission.height) continue
      within++
      expect(insidePolygon(mission.levels[0]!.surfaces[0]!.points, { x, y })).toBe(true)
    }
    expect(within).toBeGreaterThan(20)
  })
})

describe('the light of a mission', () => {
  it('leaves the other eras as they were', () => {
    for (const era of ['1943', 'cold-war', '2020s']) {
      for (const light of ['day', 'dusk', 'night'] as const) expect(lightingOf(missionOf({ era, light }))).toBe(LIGHTING[light])
    }
  })

  it('is that of Mars on the ground and a white sun on black in orbit', () => {
    for (const light of ['day', 'dusk', 'night'] as const) {
      const mars = lightingOf(missionOf({ ...AIRLESS, ground: 'regolith', light }))
      const orbit = lightingOf(missionOf({ ...AIRLESS, ground: 'deck', light }))
      expect(mars).not.toBe(LIGHTING[light])
      expect(orbit.strength).toBeGreaterThan(mars.strength)
      // Enough for a guard to stand out from the deck.
      expect(orbit.ambient).toBeGreaterThan(1)
    }
  })
})

describe('a room without air', () => {
  it('is known once breached, and what stands in it is drawn colder', () => {
    const mission = yard()
    expect(breachedRooms(mission, 0)).toEqual([])
    const rooms = breachedRooms(withBreach(mission, 0), 0)
    expect(rooms.length).toBeGreaterThan(0)
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 2)
    mesh.userData.places = [
      { model: 'desk', x: 52, y: 9, turn: 0 },
      { model: 'crate', x: 30, y: 12, turn: 0 },
    ]
    for (const i of [0, 1]) mesh.setColorAt(i, new THREE.Color(1, 1, 1))
    const props = new THREE.Group().add(mesh)
    const colour = (i: number) => {
      const color = new THREE.Color()
      mesh.getColorAt(i, color)
      return color
    }
    chill(props, rooms)
    chill(props, rooms)
    expect(colour(0).b).toBeGreaterThan(colour(0).r)
    expect(colour(0).b).toBeCloseTo(0.78)
    expect(colour(1).r).toBe(1)
    chill(props, [])
    expect(colour(0).r).toBe(1)
  })
})
