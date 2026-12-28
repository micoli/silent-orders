import type { Mission } from '../shared/mission/compile'
import { isOrbital, SPACE_COLOUR } from './orbit'

export interface Lighting {
  background: number
  sky: number
  ground: number
  ambient: number
  sun: number
  strength: number
}

export const LIGHTING: Record<Mission['light'], Lighting> = {
  day: { background: 0x1a2320, sky: 0xdfeaf2, ground: 0x6c7566, ambient: 1.9, sun: 0xfff0d2, strength: 2.2 },
  dusk: { background: 0x241d24, sky: 0xe8c3b4, ground: 0x5a5060, ambient: 1.6, sun: 0xffb070, strength: 2 },
  night: { background: 0x0b1018, sky: 0x9fb8e0, ground: 0x39465c, ambient: 1.5, sun: 0xaac4ff, strength: 1.1 },
}

// An ochre sky and a small, soft sun; the dusk of Mars is blue around it.
const MARS: Record<Mission['light'], Lighting> = {
  day: { background: 0x2a1a14, sky: 0xf0c49a, ground: 0x7a4a36, ambient: 2, sun: 0xffe6cc, strength: 1.7 },
  dusk: { background: 0x1f161b, sky: 0xc99a86, ground: 0x5c3a38, ambient: 1.7, sun: 0xb9d2ff, strength: 1.4 },
  night: { background: 0x140d0e, sky: 0xc0a8ac, ground: 0x4a3638, ambient: 1.5, sun: 0xbfcbff, strength: 0.9 },
}

// No sky to scatter the light: a hard white sun and dark sides, with enough left to tell a guard from the deck.
const ORBIT: Record<Mission['light'], Lighting> = {
  day: { background: SPACE_COLOUR, sky: 0xc4d2ea, ground: 0x2c3242, ambient: 1.25, sun: 0xffffff, strength: 3.2 },
  dusk: { background: SPACE_COLOUR, sky: 0xb4c2e0, ground: 0x2a2e3e, ambient: 1.25, sun: 0xfff4ea, strength: 2.5 },
  night: { background: SPACE_COLOUR, sky: 0xa8bce4, ground: 0x343c52, ambient: 1.45, sun: 0xeef3ff, strength: 1.7 },
}

export const lightingOf = (mission: Mission): Lighting => {
  if (mission.era !== '2350') return LIGHTING[mission.light]
  return (isOrbital(mission) ? ORBIT : MARS)[mission.light]
}
