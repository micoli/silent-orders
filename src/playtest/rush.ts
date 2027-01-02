import type { Mission } from '../shared/mission/compile'
import type { SpecialistKind } from '../shared/mission/schema'
import type { Command } from '../shared/world/commands'
import { TICK_SECONDS } from '../shared/world/rules'
import { World } from '../shared/world/world'
import { leastAir } from './air'
import { dogIdOf, targetOf } from './devices'
import type { Step, Walkthrough } from './walkthrough'

const LIMIT = 900

const commandsOf = (world: World, step: Step): Command[] => {
  const { mission } = world
  if ('steak' in step) {
    const dog = world.guards.find(({ id }) => id === dogIdOf(mission, step.steak))
    return dog ? [{ do: 'steak', target: { at: { level: dog.level, x: dog.x, y: dog.y } } }] : []
  }
  if ('go' in step) return [{ do: 'walk', to: { level: step.go[2] ?? 0, x: step.go[0], y: step.go[1] }, running: false }]
  if ('cut' in step) return [{ do: 'cut', target: { at: { level: step.cut[2] ?? 0, x: step.cut[0], y: step.cut[1] } } }]
  if ('take' in step) return [{ do: 'take', target: { objective: step.take } }]
  if ('charge' in step) return [{ do: 'charge', target: { objective: step.charge } }]
  if ('detonate' in step) return [{ do: 'detonate', target: { objective: step.detonate } }]
  if ('stun' in step) return [{ do: 'stun', target: { guard: step.stun } }]
  if ('knife' in step) return [{ do: 'knife', target: { guard: step.knife } }]
  if ('uniform' in step) return [{ do: 'uniform', target: { guard: step.uniform } }]
  if ('snipe' in step) return [{ do: 'snipe', target: { guard: step.snipe } }]
  if ('drown' in step) return [{ do: 'drown', target: { guard: step.drown } }]
  if ('disable' in step) return [{ do: 'disable', target: targetOf(mission, step.disable) }]
  if ('railgun' in step) return [{ do: 'railgun', target: { guard: step.railgun } }]
  if ('hack' in step) return [{ do: 'hack', target: targetOf(mission, step.hack) }]
  if ('refill' in step) return [{ do: 'refill', target: { station: step.refill } }]
  if ('breach' in step) return [{ do: 'charge', target: { panel: step.breach } }]
  if ('wait' in step) return [{ do: 'wait' }]
  if ('escort' in step) {
    const objective = mission.objectives[step.escort]
    if (objective?.kind !== 'escort') return []
    const ward = mission.wards.slice(0, objective.group).reduce((sum, { members }) => sum + members.length, 0)
    return [{ do: 'escort', target: { ward } }]
  }
  return []
}

// Follows the same idea without a look at the guards, as someone in a hurry would.
export const rushThrough = (mission: Mission, steps: Walkthrough): World => {
  const world = new World(mission)
  // Running out of air, even for a moment, is no way to win.
  const isShort = () => !!mission.airRooms && world.specialists.some(({ supply }) => supply < leastAir(mission))
  const until = (isOver: () => boolean) => {
    while (world.outcome === 'playing' && world.time < LIMIT && !isOver()) {
      world.step(TICK_SECONDS)
      if (isShort()) world.outcome = 'lost'
    }
  }
  const isIdle = (kind: SpecialistKind) => () => world.specialists.some((who) => who.kind === kind && !who.order && !who.legs.length)
  for (const step of steps) {
    for (const command of commandsOf(world, step)) world.order(step.who, command)
    until(isIdle(step.who))
  }
  const { level, points } = mission.extraction
  const middle = { level, x: (points[0]!.x + points[2]!.x) / 2, y: (points[0]!.y + points[2]!.y) / 2 }
  for (const { kind } of world.specialists) world.walkTo(kind, middle)
  until(() => false)
  return world
}
