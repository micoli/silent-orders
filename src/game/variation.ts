import * as THREE from 'three'
import type { Placed } from './props'
import { VARIANTS, variantName } from './variants'

// How far each may turn from its place, in radians: any way for the round ones, barely for those whose footprint is longer than wide.
const FREE = Math.PI
const BARELY = 0.2
const TURNS: Record<string, number> = {
  tree: FREE,
  pine: FREE,
  'snowy-pine': FREE,
  'dead-tree': FREE,
  palm: FREE,
  baobab: FREE,
  acacia: FREE,
  'jungle-tree': FREE,
  'banana-tree': FREE,
  cactus: BARELY,
  'termite-mound': FREE,
  rock: FREE,
  bush: BARELY,
  'big-rock': BARELY,
  snowdrift: BARELY,
  crater: FREE,
}

export const isWild = (model: string) => model in TURNS

// Between 0 and 1, always the same for a place, so that every player sees the same map.
export const chance = (x: number, y: number, salt: number): number => {
  const value = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453
  return value - Math.floor(value)
}

export const variantOf = ({ model, x, y }: Placed): string => variantName(model, Math.floor(chance(x, y, 10) * (VARIANTS[model] ?? 1)))

export interface Variation {
  angle: number
  scale: THREE.Vector3
  tint: THREE.Color
}

export const variationOf = ({ model, x, y }: Placed): Variation => {
  const turn = TURNS[model]
  if (turn === undefined) return { angle: 0, scale: new THREE.Vector3(1, 1, 1), tint: new THREE.Color(1, 1, 1) }
  const around = (salt: number, reach: number) => (chance(x, y, salt) * 2 - 1) * reach
  const width = 1 + around(2, 0.1)
  const light = 0.94 + around(4, 0.12)
  const warmth = around(5, 0.1)
  return {
    angle: around(1, turn),
    scale: new THREE.Vector3(width, 1 + around(3, 0.1), width),
    tint: new THREE.Color(light * (1 + warmth), light, light * (1 - warmth)),
  }
}
