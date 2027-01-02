import type { MissionJson, SpecialistKind } from '../mission/schema'
import { ABILITIES, type Command, hasAbility } from './commands'
import type { Specialist } from './specialist'

export const MAX_STEPS = 5

export interface Step {
  id: number
  kind: SpecialistKind
  command: Command
  state: 'ready' | 'underway' | 'done'
}

export interface Rendezvous {
  id: number
  rendezvous: true
}

export type PlanItem = Step | Rendezvous

export interface Plan {
  // The steps of a specialist follow each other in this order. Steps of different ones only wait for each other at a rendezvous.
  items: PlanItem[]
  // What was carried out before the plan was stopped, kept to start all of it over.
  past: PlanItem[]
  running: boolean
  // The step that stopped the plan.
  failed: number | null
  nextId: number
}

export const emptyPlan = (): Plan => ({ items: [], past: [], running: false, failed: null, nextId: 0 })

export const isStep = (item: PlanItem): item is Step => 'command' in item

export const stepsOf = ({ items }: Pick<Plan, 'items'>, kind?: SpecialistKind): Step[] =>
  items.filter(isStep).filter((step) => !kind || step.kind === kind)

export const isAhead = ({ state }: Step): boolean => state !== 'done'

// Carried out to its end, and waiting for the players to keep it or not.
export const isFinished = (plan: Plan): boolean => !plan.running && plan.items.some(isStep) && !stepsOf(plan).some(isAhead)

// Saves made before plans had several steps.
export const planFromPrepared = (prepared: Partial<Record<SpecialistKind, Command>> = {}): Plan => {
  const items = Object.entries(prepared).map(([kind, command], id): Step => ({ id, kind: kind as SpecialistKind, command, state: 'ready' }))
  return { ...emptyPlan(), items, nextId: items.length }
}

// A rendezvous only makes sense after a step.
const isUseful = (item: PlanItem, i: number, items: PlanItem[]): boolean => isStep(item) || (i > 0 && isStep(items[i - 1]!))

const asReady = (item: PlanItem): PlanItem => (isStep(item) ? { ...item, state: 'ready' } : item)

// The whole plan, ready to be launched from its first step.
export const renewed = ({ items, past, nextId }: Plan): Plan => ({
  ...emptyPlan(),
  items: [...past, ...items].filter(isUseful).map(asReady),
  nextId,
})

const insertAfter = (items: PlanItem[], item: PlanItem, after: number | null): PlanItem[] => {
  const place = items.findIndex(({ id }) => id === after)
  return place < 0 ? [...items, item] : items.toSpliced(place + 1, 0, item)
}

export const withStep = (plan: Plan, kind: SpecialistKind, command: Command, after: number | null): Plan => ({
  ...plan,
  items: insertAfter(plan.items, { id: plan.nextId, kind, command, state: 'ready' }, after),
  // With nothing left of the one before, this is another plan.
  past: plan.items.length ? plan.past : [],
  nextId: plan.nextId + 1,
})

export const withCommand = (plan: Plan, id: number, command: Command): Plan => ({
  ...plan,
  items: plan.items.map((item) => (item.id === id ? { ...item, command } : item)),
  failed: plan.failed === id ? null : plan.failed,
})

export const without = (plan: Plan, isGone: (item: PlanItem) => boolean): Plan => {
  const items = plan.items.filter((item) => !isGone(item)).filter(isUseful)
  if (!items.some(isStep)) return { ...emptyPlan(), nextId: plan.nextId }
  return { ...plan, items, failed: items.some(({ id }) => id === plan.failed) ? plan.failed : null }
}

// The items between two rendezvous.
export const phasesOf = (items: PlanItem[]): Step[][] => {
  const phases: Step[][] = [[]]
  for (const item of items) {
    if (isStep(item)) phases.at(-1)!.push(item)
    else phases.push([])
  }
  return phases
}

// How many steps of the same specialist come before, since the last rendezvous.
const rankIn = (phase: Step[], step: Step): number => phase.filter(({ kind }) => kind === step.kind).indexOf(step)

// After a step, everyone meets once they have done as many steps as that one: those further in the same phase wait for it.
// Null when there is nothing to meet after, or already a rendezvous.
export const withRendezvous = (plan: Plan, after: number | null): Plan | null => {
  const met = addRendezvous(plan, after)
  return met.items.every(isUseful) ? met : null
}

const addRendezvous = (plan: Plan, after: number | null): Plan => {
  const rendezvous: Rendezvous = { id: plan.nextId, rendezvous: true }
  const nextId = plan.nextId + 1
  const phase = phasesOf(plan.items).find((steps) => steps.some(({ id }) => id === after))
  if (!phase) return { ...plan, items: [...plan.items, rendezvous], nextId }
  const rank = rankIn(phase, phase.find(({ id }) => id === after)!)
  const start = plan.items.indexOf(phase[0]!)
  const [early, late] = [phase.filter((step) => rankIn(phase, step) <= rank), phase.filter((step) => rankIn(phase, step) > rank)]
  return { ...plan, items: plan.items.toSpliced(start, phase.length, ...early, rendezvous, ...late), nextId }
}

export const withState = (plan: Plan, id: number, state: Step['state']): Plan => ({
  ...plan,
  items: plan.items.map((item) => (item.id === id && isStep(item) ? { ...item, state } : item)),
})

// Keeps what is left to do. What is under way comes to its end by itself, unless it is what failed.
export const stopped = (plan: Plan, failed: number | null = null): Plan => {
  const left = plan.items.filter((item) => !isStep(item) || item.state === 'ready' || item.id === failed)
  const items = left.some(isStep) ? left.filter(isUseful) : []
  const past = [...plan.past, ...plan.items.filter((item) => !items.includes(item))]
  return { items: items.map(asReady), past, running: false, failed, nextId: plan.nextId }
}

// The steps that can start now: the next one of each specialist who is doing nothing, up to the next rendezvous.
export const startable = (plan: Plan): Step[] => {
  const phase = phasesOf(plan.items).find((steps) => steps.some(isAhead)) ?? []
  const next = phase.filter(isAhead).filter((step, i, ahead) => ahead.findIndex(({ kind }) => kind === step.kind) === i)
  return next.filter(({ state }) => state === 'ready')
}

// What a specialist still has to do up to an item of the plan, or up to its end.
export const aheadUntil = ({ items }: Plan, kind: SpecialistKind, last: number | null): Step[] => {
  const place = items.findIndex(({ id }) => id === last)
  return stepsOf({ items: place < 0 ? items : items.slice(0, place + 1) }, kind).filter(isAhead)
}

type Action = Command['do']

export const takesBody = (action: Action): boolean => action === 'carry' || action === 'haul'

export const isLadenAfter = (who: Pick<Specialist, 'carrying'>, before: Action[]): boolean => {
  const burden = before.findLast((each) => takesBody(each) || each === 'drop')
  return burden ? takesBody(burden) : who.carrying !== null
}

const supplyOf = (action: Action) =>
  action === 'walk' || action === 'crawl' || action === 'drop' || action === 'wait' ? undefined : ABILITIES[action].supply

// Whether a step may work out after others that did. What depends on where people will be is only known in due time.
export const canFollow = (
  who: Pick<Specialist, 'kind' | 'carrying' | 'uniform' | 'supplies' | 'loot'>,
  era: MissionJson['era'],
  before: Action[],
  action: Action,
  isEscorting = false,
): boolean => {
  const laden = isLadenAfter(who, before)
  if (action === 'walk') return true
  if (action === 'drop') return laden
  if (action === 'wait') return before.includes('escort') || isEscorting
  if (laden) return false
  if (action === 'crawl') return true
  if (!hasAbility(who.kind, era, action)) return false
  if (action === 'talk' && !who.uniform && !before.includes('uniform')) return false
  if (action === 'loot' && !who.loot) return false
  const supply = supplyOf(action)
  const found = who.loot?.supply === supply ? before.filter((each) => each === 'loot').length * who.loot!.count : 0
  return !supply || who.supplies[supply] + found > before.filter((each) => supplyOf(each) === supply).length
}

const DEADLY: Action[] = ['knife', 'shoot', 'snipe', 'railgun']
const SNARES: Action[] = ['trap', 'grenade', 'charge', 'detonate']

const isDoneTo = (command: Command, guard: number, actions: Action[]): boolean =>
  actions.includes(command.do) && 'target' in command && 'guard' in command.target && command.target.guard === guard

// Whether an action could kill a guard, wherever they are by then.
const mayKill = (command: Command, guard: number): boolean => SNARES.includes(command.do) || isDoneTo(command, guard, DEADLY)

// The same, or only stun them.
export const mayFell = (command: Command, guard: number): boolean => mayKill(command, guard) || isDoneTo(command, guard, ['stun'])

export const mayTie = (command: Command, guard: number): boolean => isDoneTo(command, guard, ['tie', 'bind', 'haul'])

// Whether an action could leave a guard to be looted.
export const mayYield = (command: Command, guard: number): boolean => mayKill(command, guard) || mayTie(command, guard)
