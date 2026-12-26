import type { WorldState } from '../shared/world/world'

const round = (value: number) => Math.round(value * 1000) / 1000

const rounded = <T>(value: T): T => {
  if (typeof value === 'number') return (Number.isInteger(value) ? value : round(value)) as T
  if (Array.isArray(value)) return value.map(rounded) as T
  if (typeof value !== 'object' || value === null) return value
  return Object.fromEntries(Object.entries(value).map(([key, each]) => [key, rounded(each)])) as T
}

// What the others need to draw the mission and to aim: neither where the guards are heading nor more precision than the eye can see.
export const lighten = (state: WorldState): WorldState =>
  rounded({
    ...state,
    guards: state.guards.map((guard) => ({ ...guard, legs: [], patrol: [] })),
    vehicles: state.vehicles.map((vehicle) => ({ ...vehicle, patrol: [] })),
    specialists: state.specialists.map((who) => ({ ...who, legs: who.legs.slice(-1).map(({ to }) => ({ to, link: null })) })),
  })
