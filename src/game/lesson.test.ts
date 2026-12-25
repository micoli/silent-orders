import { expect, it } from 'vitest'
import { compile } from '../shared/mission/compile'
import { missionById } from '../shared/mission/missions'
import { medalsOf } from '../shared/world/medals'
import { LESSONS, LessonDriver } from './lesson'

const FRAME = 1 / 60
const LIMIT_SECONDS = 600

it.each(Object.keys(LESSONS))('shows %s won with every medal, unnoticed, each order explained', (id) => {
  const json = missionById(id)!
  const steps = LESSONS[id]!
  const lesson = new LessonDriver(compile(json), steps)
  const explained = new Set<number>()
  for (let time = 0; time < LIMIT_SECONDS && lesson.world.outcome === 'playing'; time += FRAME) {
    lesson.advance(FRAME)
    if (lesson.reading) explained.add(lesson.index)
    expect(lesson.world.guards.every(({ detection }) => detection === 0)).toBe(true)
  }
  expect(medalsOf(lesson.world, json.par)).toHaveLength(3)
  expect(explained.size).toBe(steps.length)
})

it('ends the same when skipping from one order to the next', () => {
  const lesson = new LessonDriver(compile(missionById('training-yard')!), LESSONS['training-yard']!)
  for (let time = 0; time < LIMIT_SECONDS && lesson.world.outcome === 'playing'; time += FRAME) {
    lesson.skip()
    lesson.advance(FRAME)
  }
  expect(lesson.world.outcome).toBe('won')
  expect(lesson.world.alerts).toBe(0)
})
