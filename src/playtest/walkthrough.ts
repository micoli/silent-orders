import type { MissionJson, SpecialistKind } from '../shared/mission/schema'

type Who = { who: SpecialistKind }
type Place = [x: number, y: number, level?: number]

// By its place in its list, from 0; locked doors are counted level after level.
export type Device = { alarm: number } | { lock: number } | { camera: number }
export type HackDevice = Device | { airlock: number }

// The idea a player has of how to win: who does what, in order. How to get there unseen is up to them.
export type Step =
  | (Who & { go: Place })
  | (Who & { take: number })
  | (Who & { charge: number })
  // Fires the charges on a detonator once a convoy is within reach of them; the number of one of their objectives.
  | (Who & { detonate: number })
  | (Who & { cut: Place })
  | (Who & { stun: number })
  | (Who & { knife: number })
  | (Who & { uniform: number })
  | (Who & { snipe: number })
  | (Who & { drown: number })
  // Throws a steak where a dog eats it and falls asleep unseen; by its place in the dogs of the mission.
  | (Who & { steak: number })
  | (Who & { disable: Device })
  | (Who & { railgun: number })
  | (Who & { hack: HackDevice })
  // By the place of the station among those of the mission, and of the panel among its panels.
  | (Who & { refill: number })
  | (Who & { breach: number })
  // Takes in charge the ward group of an objective, or leaves whoever follows where they are.
  | (Who & { escort: number })
  | (Who & { wait: true })
  // Carries a body to a place and leaves it there.
  | (Who & { hide: number; at: Place })

export type Walkthrough = Step[]

const OF_2350 = ['railgun', 'hack', 'refill', 'breach']
const BEFORE_2350 = ['snipe', 'disable', 'steak']

// The orders that the era of a mission does not have.
export const walkthroughProblems = (era: MissionJson['era'], steps: Walkthrough): string[] => {
  const refused = era === '2350' ? BEFORE_2350 : OF_2350
  return steps.flatMap((step, i) => {
    const order = refused.find((each) => each in step)
    return order ? [`Step ${i} of the walkthrough: there is no ${order} in ${era}`] : []
  })
}
