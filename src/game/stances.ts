import type { Guard } from '../shared/world/guard'
import { isLow, type Specialist } from '../shared/world/specialist'
import type { Ward } from '../shared/world/ward'
import type { Stance } from './pose'

const AT_WORK: Partial<Record<NonNullable<Specialist['order']>['do'], Stance>> = {
  talk: 'talk',
  shoot: 'aim',
  snipe: 'aim',
  drown: 'crawl',
  grenade: 'throw',
  stone: 'throw',
  steak: 'throw',
  railgun: 'aim',
  pulse: 'throw',
  hologram: 'throw',
}

// On stairs people walk; a ladder or a wall takes their hands too.
const climbs = ({ climbed, legs }: Specialist | Guard | Ward) => climbed > 0 && !!legs[0]?.link && legs[0].link.kind !== 'stairs'

export const stanceOf = (who: Specialist): Stance => {
  if (who.condition !== 'up') return 'down'
  if (climbs(who)) return 'climb'
  if (who.carrying !== null) return 'carry'
  if (who.waiting) return 'hide'
  if (who.order && who.worked > 0) return AT_WORK[who.order.do] ?? 'work'
  if (isLow(who) && !who.climbed) return 'crawl'
  return who.armedFor > 0 && !who.moving ? 'aim' : 'stand'
}

export const wardStanceOf = (ward: Ward, tied: boolean): Stance => {
  if (ward.condition !== 'up') return 'down'
  if (tied) return 'tied'
  if (climbs(ward)) return 'climb'
  return ward.crawling ? 'crawl' : 'stand'
}

export const guardStanceOf = (guard: Guard): Stance => {
  if (guard.carried) return 'carried'
  if (guard.condition === 'crying') return 'struggle'
  if (guard.tied) return 'tied'
  if (guard.condition !== 'up') return 'down'
  if (guard.ride?.aboard) return guard.ride.seat ? 'sit' : 'drive'
  if (climbs(guard)) return 'climb'
  if (guard.state === 'alert') return 'aim'
  return guard.state === 'calm' ? 'stand' : 'ready'
}
