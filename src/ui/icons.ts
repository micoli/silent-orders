import type { SpecialistKind } from '../shared/mission/schema'
import type { Ability } from '../shared/world/commands'

export const ABILITY_ICONS: Record<Ability, string> = {
  knife: '🗡️',
  stun: '✊',
  carry: '🧍',
  shoot: '🔫',
  take: '🤲',
  heal: '💊',
  revive: '🩹',
  uniform: '👔',
  talk: '💬',
  stone: '🪨',
  cut: '✂️',
  trap: '🪤',
  charge: '🧨',
  grenade: '💣',
}

export const SPECIALIST_ICONS: Record<SpecialistKind, string> = {
  infiltrator: '🥷',
  marksman: '🎯',
  sapper: '🧨',
  diver: '🤿',
  spy: '🕵️',
  technician: '🔧',
}
