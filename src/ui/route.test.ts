import { describe, expect, it } from 'vitest'
import { missionById } from '../shared/mission/missions'
import { parseRoute, type Route, urlOf } from './route'

const read = (href: string) => {
  const url = new URL(href)
  return parseRoute(url.hash, url.search)
}

describe('routes', () => {
  it('reads back what it writes', () => {
    const routes: Route[] = [
      { screen: 'title' },
      { screen: 'news' },
      { screen: 'operations', era: '1943', unfinished: undefined, mission: undefined },
      { screen: 'operations', era: 'cold-war', unfinished: true, mission: undefined },
      { screen: 'operations', era: '2020s', unfinished: true, mission: 'training-yard' },
      { screen: 'play', mission: 'training-yard' },
      { screen: 'lesson', mission: 'training-yard' },
      { screen: 'room', code: 'ABCDE', era: undefined },
      { screen: 'room', code: 'ABCDE', era: '2020s' },
    ]
    for (const route of routes) expect(read(urlOf(route, 'https://game.test/sub/'))).toEqual(route)
  })

  it('names the era of a mission in its address', () => {
    const mission = 'training-yard'
    const { era } = missionById(mission)!
    expect(urlOf({ screen: 'play', mission }, 'https://game.test/')).toBe(`https://game.test/#/play/${era}/${mission}`)
  })

  it('falls back to the title on an unknown mission or a room without code', () => {
    expect(read('https://game.test/#/play/nowhere')).toEqual({ screen: 'title' })
    expect(read('https://game.test/#/room')).toEqual({ screen: 'title' })
  })

  it('keeps the invitation while joining and drops it elsewhere', () => {
    const invited = 'https://game.test/?room=ABCDE'
    expect(urlOf({ screen: 'together' }, invited)).toBe('https://game.test/?room=ABCDE#/together')
    expect(urlOf({ screen: 'title' }, invited)).toBe('https://game.test/')
  })
})
