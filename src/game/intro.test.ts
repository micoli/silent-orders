import { describe, expect, it } from 'vitest'
import { MISSIONS, missionById } from '../shared/mission/missions'
import { Intro, shotsOf } from './intro'

const FRAME = 1 / 60
const bank = missionById('bank')!

describe('shotsOf', () => {
  it('opens on the map, shows what to do, and ends on the team', () => {
    const kinds = shotsOf(bank, 0).map(({ subject }) => subject.kind)
    expect(kinds[0]).toBe('opening')
    expect(kinds).toContain('objective')
    expect(kinds.slice(-2)).toEqual(['extraction', 'team'])
  })

  it.each(MISSIONS.map((mission) => [mission.id, mission] as const))('stays short and on the map of %s', (_, mission) => {
    const shots = shotsOf(mission, mission.briefing?.fr.length ?? 0)
    expect(shots.reduce((sum, { seconds }) => sum + seconds, 0)).toBeLessThan(40)
    for (const { view } of shots) {
      expect(view.x).toBeGreaterThanOrEqual(0)
      expect(view.x).toBeLessThanOrEqual(mission.width)
      expect(view.y).toBeGreaterThanOrEqual(0)
      expect(view.y).toBeLessThanOrEqual(mission.height)
      expect(mission.levels[view.level]).toBeDefined()
    }
  })
})

describe('Intro', () => {
  it('never jumps, and ends by itself on the team', () => {
    const intro = new Intro(shotsOf(bank, 100))
    let last = intro.view
    for (let time = 0; time < 60 && !intro.over; time += FRAME) {
      intro.advance(FRAME)
      if (intro.over) break
      const { view } = intro
      expect(Math.hypot(view.x - last.x, view.y - last.y)).toBeLessThan(1)
      expect(Math.abs(view.span - last.span)).toBeLessThan(1)
      last = view
    }
    expect(intro.over).toBe(true)
    expect(intro.view).toEqual(intro.shots.at(-1)!.view)
  })

  it('goes to the next shot, or straight to the end', () => {
    const intro = new Intro(shotsOf(bank, 100))
    intro.next()
    expect(intro.shot.subject.kind).toBe('objective')
    intro.skip()
    expect(intro.over).toBe(true)
  })

  it('cuts when it must stay still', () => {
    const intro = new Intro(shotsOf(bank, 100))
    intro.still = true
    intro.next()
    expect(intro.view).toEqual(intro.shots[1]!.view)
  })
})
