import { describe, expect, it } from 'vitest'
import { MISSIONS } from '../shared/mission/missions'
import { isAvailable, modelsFor } from './availability'

describe('what an era offers', () => {
  it('holds everything the missions already use', () => {
    const anachronisms = MISSIONS.flatMap((mission) => {
      const used = [
        ...mission.levels.flatMap(({ furniture }) => furniture.map(({ model }) => model)),
        ...mission.objectives.flatMap((each) => (each.kind === 'destroy' ? [each.target.model] : [])),
        ...mission.objectives.flatMap((each) => (each.kind === 'take' ? [each.item] : [])),
      ]
      return used.filter((name) => !isAvailable(name, mission.era)).map((name) => `${mission.id} (${mission.era}): ${name}`)
    })
    expect([...new Set(anachronisms)]).toEqual([])
  })

  it('keeps the eras apart', () => {
    expect(modelsFor('1943')).not.toContain('drone')
    expect(modelsFor('2350')).not.toContain('tree')
    expect(modelsFor('2020s')).not.toContain('dome')
  })
})
