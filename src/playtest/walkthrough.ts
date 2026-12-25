import type { SpecialistKind } from '../shared/mission/schema'

type Who = { who: SpecialistKind }
type Place = [x: number, y: number, level?: number]

// The idea a player has of how to win: who does what, in order. How to get there unseen is up to them.
export type Step =
  | (Who & { go: Place })
  | (Who & { take: number })
  | (Who & { charge: number })
  | (Who & { cut: Place })
  | (Who & { stun: number })
  | (Who & { knife: number })
  | (Who & { uniform: number })
  // Carries a body to a place and leaves it there.
  | (Who & { hide: number; at: Place })

export type Walkthrough = Step[]
