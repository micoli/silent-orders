import type { Mission } from '../shared/mission/compile'

interface Lighting {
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
