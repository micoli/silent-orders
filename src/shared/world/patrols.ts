import { radians } from '../geometry/angle'
import type { Mission } from '../mission/compile'
import { visibleStretches } from '../space/stretches'
import { coneOf, type Guard, guardEye } from './guard'
import { CHEST, TICK_SECONDS } from './rules'
import type { Vehicle } from './vehicle'
import { World } from './world'

export interface PatrolFrame {
  time: number
  guards: Guard[]
  vehicles: Vehicle[]
}

// Where the guards of a mission are while nothing disturbs them.
export const patrolFrames = (mission: Mission, seconds: number, every: number): PatrolFrame[] => {
  const world = new World(mission)
  world.specialists.length = 0
  const frames: PatrolFrame[] = []
  const ticks = Math.round(every / TICK_SECONDS)
  for (let time = 0; time <= seconds; time += every) {
    frames.push({ time, guards: world.guards.map((guard) => ({ ...guard })), vehicles: world.vehicles.map((each) => ({ ...each })) })
    for (let i = 0; i < ticks; i++) world.step(TICK_SECONDS)
  }
  return frames
}

export const HEAT_CELL = 0.5
const RAYS = 18
const STEP = 0.4

// For each half cell of a level, the share of the frames in which a guard would notice someone standing there.
export const watchedShare = (mission: Mission, frames: PatrolFrame[], level: number): Float32Array => {
  const [columns, rows] = [mission.width / HEAT_CELL, mission.height / HEAT_CELL]
  const counts = new Float32Array(columns * rows)
  const lastFrame = new Int32Array(columns * rows).fill(-1)
  frames.forEach(({ guards }, frame) => {
    for (const guard of guards) {
      const { degrees, far } = coneOf(guard)
      for (let i = 0; i < RAYS; i++) {
        const angle = guard.facing + radians(((i + 0.5) / RAYS - 0.5) * degrees)
        for (const [from, to] of visibleStretches(mission, guardEye(guard), angle, level, CHEST.standing, far)) {
          for (let reach = from; reach < to; reach += STEP) {
            const column = Math.floor((guard.x + Math.cos(angle) * reach) / HEAT_CELL)
            const row = Math.floor((guard.y + Math.sin(angle) * reach) / HEAT_CELL)
            if (column < 0 || row < 0 || column >= columns || row >= rows) continue
            const cell = row * columns + column
            if (lastFrame[cell] === frame) continue
            lastFrame[cell] = frame
            counts[cell]!++
          }
        }
      }
    }
  })
  return counts.map((count) => count / Math.max(1, frames.length))
}
