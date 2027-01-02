import type { Ability } from '../shared/world/commands'

export const CRAWL_KEY = 'c'
export const WAIT_KEY = ','
export const ABILITY_KEYS: Record<Ability, string> = {
  knife: 'k',
  stun: 't',
  tie: 'n',
  // Shared with tying up, which comes first.
  gag: 'n',
  bind: 'n',
  haul: 'n',
  carry: 'g',
  shoot: 'f',
  take: 'x',
  // Shared with taking, which comes first.
  refill: 'x',
  loot: 'm',
  heal: 'h',
  revive: 'r',
  uniform: 'u',
  talk: 'y',
  stone: 'z',
  cut: 'w',
  trap: 'a',
  charge: 'd',
  detonate: 'b',
  grenade: 's',
  snipe: 'i',
  disable: 'o',
  drown: 'j',
  // Each takes the key of the one it replaces in 2350.
  railgun: 'i',
  pulse: 's',
  hologram: 'z',
  hack: 'o',
  escort: '.',
  steak: 'a',
}
