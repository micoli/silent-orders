import { insidePolygon } from '../geometry/polygon'
import { type Mission, pointsOf, type Zone } from '../mission/compile'
import { type Effect, isDeadline, type MissionEvent } from '../mission/events'
import type { Spot } from '../mission/schema'
import type { World } from './world'

export interface EventState {
  // When the radio announced it, null before that.
  warned: number | null
  fired: boolean
}

export const newEvents = ({ events }: Mission): EventState[] => events.map(() => ({ warned: null, fired: false }))

const effectsOf = (mission: Mission, states: EventState[]): Effect[] =>
  mission.events.flatMap((event, i) => (states[i]?.fired ? event.effects : []))

export const movedExtraction = (mission: Mission, states: EventState[]): Zone | null => {
  const moved = effectsOf(mission, states).findLast((effect) => effect.kind === 'extraction')
  return moved ? { level: moved.level, points: pointsOf(moved.shape) } : null
}

export const isRevealed = (mission: Mission, states: EventState[], objective: number): boolean =>
  effectsOf(mission, states).some((effect) => effect.kind === 'objective' && effect.objective === objective)

// Whether something announced changes what it takes to win.
export const isWinPending = (mission: Mission, states: EventState[]): boolean =>
  mission.events.some(
    ({ effects }, i) =>
      states[i]!.warned !== null &&
      !states[i]!.fired &&
      effects.some(({ kind }) => kind === 'objective' || kind === 'extraction' || kind === 'convoy'),
  )

const isTriggered = (world: World, { trigger }: MissionEvent): boolean => {
  if (trigger.kind === 'objective') return world.isDone(trigger.objective)
  if (trigger.kind === 'laid') return isLaid(world, trigger.objective)
  if (trigger.kind === 'time') return world.played >= trigger.seconds
  const points = pointsOf(trigger.shape)
  const isInside = (who: Spot) => who.level === trigger.level && insidePolygon(points, who)
  if (trigger.kind === 'zone') return world.specialists.some(isInside)
  return world.guards.some((guard) => guard.id === trigger.guard && guard.condition === 'up' && isInside(guard))
}

const isLaid = (world: World, objective: number): boolean =>
  world.isDone(objective) || world.charges.some((charge) => charge.objective === objective)

// The meeting is cancelled when whoever it waits for is down before getting there.
const isCancelled = (world: World, { trigger, effects }: MissionEvent): boolean =>
  trigger.kind === 'guard' &&
  effects.some(({ kind }) => kind === 'fuse') &&
  !world.guards.some((guard) => guard.id === trigger.guard && guard.condition === 'up')

const armFuses = (world: World, { effects, warning }: MissionEvent): void => {
  for (const effect of effects) {
    if (effect.kind !== 'fuse') continue
    if (!isLaid(world, effect.objective)) world.outcome = 'lost'
    for (const charge of world.charges) {
      if (charge.objective !== effect.objective) continue
      delete charge.timed
      charge.left = warning
    }
  }
}

export const stepEvents = (world: World): void => {
  world.mission.events.forEach((event, i) => {
    const state = world.events[i]!
    if (state.fired) return
    if (state.warned === null) {
      if (isCancelled(world, event)) world.outcome = 'lost'
      if (!isTriggered(world, event)) return
      state.warned = world.time
      armFuses(world, event)
    }
    if (world.time - state.warned < event.warning) return
    state.fired = true
    for (const effect of event.effects) world.apply(effect)
  })
}

// What the radio is announcing, with the seconds left.
export const announcedBy = (world: World): { index: number; seconds: number }[] =>
  world.mission.events.flatMap((event, index) => {
    const { warned, fired } = world.events[index]!
    if (warned === null || fired || isMet(world, event)) return []
    return [{ index, seconds: Math.max(0, Math.ceil(warned + event.warning - world.time)) }]
  })

const isMet = (world: World, event: MissionEvent): boolean =>
  isDeadline(event) && event.effects.every((effect) => effect.kind === 'deadline' && world.isDone(effect.objective))
