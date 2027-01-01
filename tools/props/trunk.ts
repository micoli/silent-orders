import type { Skin } from './head.ts'
import { box, type Color, oval, spread } from './kit.ts'
import type { Part } from './mesh.ts'
import { limb, loft, type Ring } from './organic.ts'

const MAN: readonly Ring[] = [
  [0.83, 0.142, 0.102],
  [0.89, 0.168, 0.126],
  [0.99, 0.15, 0.114],
  [1.08, 0.158, 0.118],
  [1.19, 0.186, 0.136, 0, -0.006],
  [1.28, 0.207, 0.146, 0, -0.01],
  [1.35, 0.214, 0.13, 0, -0.004],
  [1.4, 0.165, 0.104],
  [1.436, 0.09, 0.08],
]
const WOMAN: readonly Ring[] = [
  [0.84, 0.14, 0.1],
  [0.89, 0.172, 0.122],
  [0.98, 0.138, 0.104],
  [1.05, 0.122, 0.096],
  [1.14, 0.15, 0.115, 0, -0.008],
  [1.21, 0.17, 0.14, 0, -0.022],
  [1.28, 0.18, 0.132, 0, -0.014],
  [1.35, 0.19, 0.108],
  [1.395, 0.15, 0.088],
  [1.43, 0.08, 0.066],
]

// Clothes keep their folds: a face each, unlike skin.
export const cloth = (rings: readonly Ring[], color: Color, sides = 8): Part => ({ ...loft(rings, color, sides), smooth: false })

// A place on the chest or on the back, as on a head: degrees from the front, then the height.
const surfaceOf =
  (rings: readonly Ring[]): Skin =>
  ([degrees, z], lift = 0) => {
    const k = Math.min(
      rings.length - 1,
      Math.max(
        1,
        rings.findIndex(([height]) => height >= z),
      ),
    )
    const [[from, ax, ay, , aAhead = 0], [to, bx, by, , bAhead = 0]] = [rings[k - 1]!, rings[k]!]
    const t = Math.min(1, Math.max(0, (z - from) / (to - from)))
    const mix = (a: number, b: number) => a + (b - a) * t
    const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)]
    const reach = 1 / Math.hypot(sin / mix(ax, bx), cos / mix(ay, by)) + lift
    return [sin * reach, mix(aAhead, bAhead) - cos * reach, z]
  }
export const chest = surfaceOf(MAN)
export const womanChest = surfaceOf(WOMAN)

// From the neck down to the top of each arm, which turns inside its end.
const yoke = (coat: Color, slim: number) =>
  spread(
    [-1, 1],
    (side): Part => ({
      ...limb(
        [
          [side * 0.05, 0.004, 1.388, 0.062 * slim],
          [side * 0.14, 0.002, 1.366, 0.061 * slim],
          [side * 0.208, 0, 1.348, 0.058 * slim],
        ],
        coat,
        8,
      ),
      smooth: false,
    }),
  )

const belt = (z: number, rx: number, ry: number) => [
  oval(0, 0, z, rx, ry, 0.046, 'black', 0.98, 14),
  box(0, -ry - 0.002, z + 0.002, 0.048, 0.018, 0.042, 'gold'),
]

export const trunk = (coat: Color, woman: boolean) =>
  woman
    ? [cloth(WOMAN, coat, 14), ...yoke(coat, 0.86), ...belt(0.955, 0.155, 0.117)]
    : [cloth(MAN, coat, 14), ...yoke(coat, 1), ...belt(0.885, 0.173, 0.13)]
