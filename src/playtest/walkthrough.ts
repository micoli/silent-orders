import type { SpecialistKind } from '../shared/mission/schema'

type Who = { who: SpecialistKind }
type Place = [x: number, y: number, level?: number]

// By its place in its list, from 0; locked doors are counted level after level.
export type Device = { alarm: number } | { lock: number } | { camera: number }

// The idea a player has of how to win: who does what, in order. How to get there unseen is up to them.
export type Step =
  | (Who & { go: Place })
  | (Who & { take: number })
  | (Who & { charge: number })
  | (Who & { cut: Place })
  | (Who & { stun: number })
  | (Who & { knife: number })
  | (Who & { uniform: number })
  | (Who & { snipe: number })
  | (Who & { drown: number })
  | (Who & { disable: Device })
  // Carries a body to a place and leaves it there.
  | (Who & { hide: number; at: Place })

export type Walkthrough = Step[]
