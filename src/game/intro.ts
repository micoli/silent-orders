import type { Point } from '../shared/geometry/polygon'
import { pointsOf } from '../shared/mission/compile'
import type { MissionJson, ObjectiveJson, Spot } from '../shared/mission/schema'

export type ShotSubject = { kind: 'opening' } | { kind: 'objective'; index: number } | { kind: 'extraction' } | { kind: 'team' }

export interface View extends Point {
  level: number
  // Cells in view along the shorter side of the screen.
  span: number
  // In radians, from the usual angle.
  yaw: number
}

export interface Shot {
  subject: ShotSubject
  view: View
  seconds: number
  // How long the camera takes to get there.
  travel: number
}

const MOST_OBJECTIVES = 3
const OPENING = { least: 5, perCharacter: 0.055, yaw: -0.45, wider: 1.25 }
const TRAVEL_SECONDS = 1.6
const SPANS = { map: 32, objective: 11, extraction: 14, team: 14 }
const SECONDS = { objective: 4, extraction: 3.2, team: 3.6 }
// How much closer the camera creeps once it has arrived.
const CREEP = 0.08

const middleOf = (points: Point[]): Point => ({
  x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
  y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
})

// Null for an objective that has no place.
export const placeOf = (objective: ObjectiveJson): Spot | null => {
  if (objective.kind === 'take') return objective.at
  if (objective.kind === 'destroy') return { level: objective.target.level, x: objective.target.x, y: objective.target.y }
  if (objective.kind === 'reach' || objective.kind === 'escort') return { level: objective.level, ...middleOf(pointsOf(objective.shape)) }
  return null
}

export const shotsOf = (json: MissionJson, readingLength: number): Shot[] => {
  const { width, height, objectives, extraction, team } = json
  const opening: Shot = {
    subject: { kind: 'opening' },
    view: { level: 0, x: width / 2, y: height / 2, span: Math.min(SPANS.map, Math.max(width, height) * 0.8), yaw: 0 },
    seconds: OPENING.least + readingLength * OPENING.perCharacter,
    travel: OPENING.least + readingLength * OPENING.perCharacter,
  }
  const closeUp = (subject: Exclude<ShotSubject, { kind: 'opening' }>, { level, x, y }: Spot): Shot => ({
    subject,
    view: { level, x, y, span: SPANS[subject.kind], yaw: 0 },
    seconds: SECONDS[subject.kind],
    travel: TRAVEL_SECONDS,
  })
  const goals = objectives
    .flatMap((objective, index) => {
      const place = placeOf(objective)
      return place && !objective.hidden ? [{ index, place, optional: objective.optional }] : []
    })
    .sort((a, b) => Number(a.optional) - Number(b.optional))
    .slice(0, MOST_OBJECTIVES)
  return [
    opening,
    ...goals.map(({ index, place }) => closeUp({ kind: 'objective', index }, place)),
    closeUp({ kind: 'extraction' }, { level: extraction.level, ...middleOf(pointsOf(extraction.shape)) }),
    closeUp({ kind: 'team' }, { level: team[0]!.start.level, ...middleOf(team.map(({ start }) => start)) }),
  ]
}

const smooth = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// The camera work that opens a mission, shot after shot.
export class Intro {
  // Cuts from one shot to the next instead of moving, for those who asked for less motion.
  still = false
  index = 0
  private elapsed = 0
  private from: View

  constructor(readonly shots: Shot[]) {
    const { view } = shots[0]!
    this.from = { ...view, span: view.span * OPENING.wider, yaw: OPENING.yaw }
  }

  get over(): boolean {
    return this.index >= this.shots.length
  }

  get shot(): Shot {
    return this.shots[Math.min(this.index, this.shots.length - 1)]!
  }

  get view(): View {
    const { view, seconds, travel } = this.shot
    if (this.over || this.still) return view
    const t = smooth(Math.min(1, this.elapsed / travel))
    const creep = 1 - (CREEP * Math.max(0, this.elapsed - travel)) / seconds
    return {
      level: t < 0.5 ? this.from.level : view.level,
      x: mix(this.from.x, view.x, t),
      y: mix(this.from.y, view.y, t),
      span: mix(this.from.span, view.span, t) * creep,
      yaw: mix(this.from.yaw, view.yaw, t),
    }
  }

  advance(seconds: number): void {
    if (this.over) return
    this.elapsed += seconds
    if (this.elapsed >= this.shot.seconds) this.next()
  }

  next(): void {
    if (this.over) return
    this.from = this.view
    this.elapsed = 0
    this.index++
  }

  skip(): void {
    this.index = this.shots.length
  }
}
