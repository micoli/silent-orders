import type { Ability } from '../shared/world/commands'

export const CRAWL_KEY = 'c'
export const ABILITY_KEYS: Record<Ability, string> = {
  knife: 'k',
  stun: 't',
  tie: 'n',
  carry: 'g',
  shoot: 'f',
  take: 'x',
  heal: 'h',
  revive: 'r',
  uniform: 'u',
  talk: 'y',
  stone: 'z',
  cut: 'w',
  trap: 'a',
  charge: 'd',
  grenade: 's',
  snipe: 'i',
  disable: 'o',
  drown: 'j',
}
