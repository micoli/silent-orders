import { box, type Color, cyl, oval, palette, spread, tube } from './kit.ts'
import type { Part } from './mesh.ts'
import { jitter, limb, loft, type Ring } from './organic.ts'

// Hats are drawn above 1.42, and everything else on the trunk.
export const cap = (color: Color, peak: Color = 'black') => [
  cyl(0, 0, 1.6, 0.15, 0.06, color, 10, 0.18),
  cyl(0, 0, 1.66, 0.18, 0.04, color, 10),
  box(0, -0.18, 1.6, 0.22, 0.12, 0.025, peak),
]
export const helmet = (color: Color) => [
  oval(0, 0, 1.55, 0.175, 0.19, 0.03, color, 0.92, 12),
  oval(0, 0, 1.58, 0.158, 0.17, 0.08, color, 0.92, 12),
  oval(0, 0, 1.66, 0.145, 0.156, 0.055, color, 0.5, 12),
]
export const pouches = (color: Color) => [
  ...spread([-0.13, 0.13], (x) => box(x, -0.15, 0.84, 0.13, 0.07, 0.14, color)),
  box(0, 0.19, 0.88, 0.3, 0.13, 0.32, color),
]
export const ushanka = (color: Color, fur: Color) => [
  oval(0, 0, 1.57, 0.152, 0.165, 0.13, color, 0.88),
  box(0, -0.15, 1.585, 0.24, 0.05, 0.09, fur, [0.9, 1]),
  ...spread([-0.145, 0.145], (x) => box(x, 0.02, 1.44, 0.05, 0.15, 0.22, fur)),
  box(0, 0.15, 1.46, 0.24, 0.05, 0.18, fur),
  box(0, -0.18, 1.61, 0.045, 0.012, 0.045, 'red'),
]
// Cut above the ears, which a headset covers.
export const combatHelmet = (color: Color) => [
  oval(0, 0.01, 1.57, 0.15, 0.165, 0.09, color, 0.96, 12),
  oval(0, 0.01, 1.66, 0.144, 0.158, 0.05, color, 0.55, 12),
  box(0, 0.13, 1.48, 0.22, 0.05, 0.12, color),
  ...spread([-0.14, 0.14], (x) => [box(x, 0.01, 1.45, 0.05, 0.09, 0.11, 'iron'), box(x, 0.01, 1.6, 0.03, 0.18, 0.03, 'iron')]),
  box(0, -0.165, 1.6, 0.06, 0.03, 0.05, 'iron'),
]
export const nightVision = () => [
  box(0, -0.19, 1.63, 0.05, 0.06, 0.04, 'iron'),
  ...spread([-0.04, 0.04], (x) => [box(x, -0.22, 1.65, 0.055, 0.1, 0.055, 'black'), box(x, -0.273, 1.66, 0.036, 0.01, 0.036, 'screen')]),
]
export const mask = (color: Color) => oval(0, -0.005, 1.35, 0.1, 0.108, 0.115, color, 1.22)
// The arms of a pair of glasses.
const temples = () =>
  spread([-1, 1], (side) =>
    limb(
      [
        [side * 0.07, -0.131, 1.535, 0.004],
        [side * 0.106, -0.05, 1.535, 0.004],
        [side * 0.112, 0.012, 1.535, 0.004],
      ],
      'black',
      4,
    ),
  )
export const shades = () => [
  ...spread([-0.042, 0.042], (x) => box(x, -0.132, 1.507, 0.056, 0.008, 0.034, 'black', [1.1, 1])),
  box(0, -0.135, 1.53, 0.036, 0.006, 0.008, 'black'),
  ...temples(),
]
export const glasses = () => [
  ...spread([-0.041, 0.041], (x) => [
    ...spread([1.503, 1.538], (z) => box(x, -0.132, z, 0.062, 0.008, 0.007, 'black')),
    ...spread([-0.0285, 0.0285], (out) => box(x + out, -0.132, 1.503, 0.007, 0.008, 0.042, 'black')),
  ]),
  box(0, -0.134, 1.53, 0.022, 0.006, 0.007, 'black'),
  ...temples(),
]
export const headset = (color: Color = 'black') => [
  ...spread([-1, 1], (side) => [
    tube(side * 0.124, 0.012, 1.512, 0.046, 0.03, 'black', 'X', 7),
    tube(side * 0.146, 0.012, 1.512, 0.036, 0.022, color, 'X', 7),
  ]),
  limb(
    [
      [0.135, -0.02, 1.49, 0.006],
      [0.118, -0.1, 1.455, 0.006],
      [0.06, -0.145, 1.446, 0.006],
    ],
    'black',
    4,
  ),
  box(0.045, -0.148, 1.437, 0.034, 0.018, 0.018, 'black'),
]
// Over the hair, for a headset worn without a hat.
export const headband = (color: Color = 'black') =>
  limb(
    [-90, -60, -30, 0, 30, 60, 90].map((degrees) => {
      const angle = (degrees * Math.PI) / 180
      return [Math.sin(angle) * 0.136, 0.014, 1.53 + Math.cos(angle) * 0.172, 0.012] as const
    }),
    color,
    5,
  )
const facets = (rings: readonly Ring[], color: Color, sides = 12): Part => ({ ...loft(rings, color, sides), smooth: false })
// Each facet in one of the colours.
export const camouflaged = (part: Part, colors: readonly Color[], seed: number): Part[] =>
  colors.map((color, k) => ({
    ...part,
    color: palette.index(color),
    faces: part.faces.filter((_, i) => Math.floor(((jitter(seed + i) + 1) / 2) * colors.length) === k),
  }))
export const WOODLAND: readonly Color[] = ['olive', 'khaki', 'olive_dark', 'olive']
export const DESERT: readonly Color[] = ['khaki', 'sand', 'olive', 'khaki']

// A woollen hat and its turned-up edge.
export const beanie = (color: Color) => [
  facets(
    [
      [1.61, 0.121, 0.136],
      [1.65, 0.117, 0.13],
      [1.688, 0.088, 0.098],
      [1.706, 0.035, 0.04],
    ],
    color,
  ),
  facets(
    [
      [1.562, 0.118, 0.132],
      [1.568, 0.128, 0.143],
      [1.612, 0.129, 0.143],
      [1.618, 0.118, 0.132],
    ],
    color,
    16,
  ),
]
export const headscarf = (color: Color) =>
  facets(
    [
      [1.578, 0.13, 0.142, 0, 0.004],
      [1.625, 0.129, 0.141, 0, 0.006],
      [1.67, 0.108, 0.118, 0, 0.008],
      [1.698, 0.06, 0.066, 0, 0.008],
      [1.704, 0.02, 0.022, 0, 0.008],
    ],
    color,
    14,
  )
// A wide brim which falls all around.
export const bushHat = (colors: readonly Color[], band: Color) => [
  ...camouflaged(
    facets(
      [
        [1.59, 0.13, 0.143],
        [1.635, 0.124, 0.137],
        [1.685, 0.112, 0.123],
        [1.7, 0.08, 0.09],
      ],
      colors[0]!,
    ),
    colors,
    3,
  ),
  oval(0, 0, 1.598, 0.134, 0.147, 0.026, band, 0.98, 12),
  ...camouflaged(
    facets(
      [
        [1.562, 0.212, 0.222],
        [1.573, 0.212, 0.222],
        [1.6, 0.13, 0.143],
      ],
      colors[0]!,
      14,
    ),
    colors,
    11,
  ),
]
export const goggles = (frame: Color = 'black') => [
  ...spread([-0.046, 0.046], (x) => [
    box(x, -0.163, 1.606, 0.092, 0.03, 0.062, frame, [0.9, 1]),
    box(x, -0.18, 1.615, 0.07, 0.008, 0.044, 'glass', [0.9, 1]),
  ]),
  oval(0, 0.006, 1.622, 0.156, 0.17, 0.026, frame, 0.97, 14),
]
export const soldierHelmet = (colors: readonly Color[]) =>
  camouflaged(
    facets(
      [
        [1.566, 0.158, 0.17, 0, 0.008],
        [1.578, 0.155, 0.168, 0, 0.006],
        [1.632, 0.148, 0.16, 0, 0.004],
        [1.67, 0.122, 0.134, 0, 0.004],
        [1.704, 0.07, 0.078, 0, 0.004],
      ],
      colors[0]!,
      14,
    ),
    colors,
    5,
  )
// Falls over one ear.
export const beret = (color: Color) => [
  facets(
    [
      [1.572, 0.124, 0.138],
      [1.592, 0.126, 0.14],
      [1.612, 0.165, 0.168, -0.024, 0.006],
      [1.642, 0.17, 0.172, -0.032, 0.008],
      [1.676, 0.118, 0.122, -0.022, 0.008],
      [1.686, 0.04, 0.04, -0.014, 0.006],
    ],
    color,
  ),
  cyl(-0.014, 0.006, 1.684, 0.006, 0.02, color, 5),
]
export const earrings = () => spread([-0.108, 0.108], (x) => box(x, -0.012, 1.44, 0.01, 0.01, 0.03, 'steel', [0.3, 0.3]))

// Worn on the trunk, where the bust shows them.
export const turtleneck = (color: Color) =>
  facets(
    [
      [1.375, 0.115, 0.1],
      [1.425, 0.084, 0.084],
      [1.452, 0.08, 0.08],
    ],
    color,
  )
export const openCollar = (color: Color) =>
  spread(
    [-1, 1],
    (side): Part => ({
      color: palette.index(color),
      vertices: [
        [side * 0.024, -0.17, 1.325],
        [side * 0.1, -0.155, 1.335],
        [side * 0.128, -0.07, 1.428],
        [side * 0.088, 0.02, 1.462],
        [side * 0.078, -0.055, 1.455],
        [side * 0.046, -0.118, 1.425],
      ],
      faces: [
        [0, 1, 2],
        [0, 2, 5],
        [5, 2, 4],
        [4, 2, 3],
      ],
    }),
  )
// An open neck, for a collar to frame.
export const neckline = (color: Color): Part => ({
  color: palette.index(color),
  vertices: [
    [0, -0.157, 1.3],
    [-0.06, -0.116, 1.4],
    [-0.055, -0.084, 1.437],
    [0.055, -0.084, 1.437],
    [0.06, -0.116, 1.4],
    [0, -0.12, 1.4],
  ],
  faces: [
    [0, 4, 5],
    [0, 5, 1],
    [5, 4, 3, 2],
    [5, 2, 1],
  ],
})
// A mask hanging from the neck, with the hoses of the bottles.
export const divingMask = (frame: Color) => [
  box(0, -0.16, 1.285, 0.19, 0.045, 0.082, frame, [0.94, 1]),
  ...spread([-0.043, 0.043], (x) => box(x, -0.185, 1.297, 0.07, 0.01, 0.056, 'glass', [1.08, 1])),
  box(0, -0.187, 1.278, 0.03, 0.03, 0.045, frame, [0.6, 0.6]),
  ...spread([-1, 1], (side) =>
    limb(
      [
        [side * 0.09, -0.15, 1.33, 0.009],
        [side * 0.11, -0.09, 1.395, 0.009],
        [side * 0.09, 0.03, 1.44, 0.009],
      ],
      frame,
      4,
    ),
  ),
]
export const hoses = (color: Color) =>
  spread([-1, 1], (side) =>
    limb(
      [
        [side * 0.08, 0.17, 1.36, 0.014],
        [side * 0.15, 0.1, 1.5, 0.014],
        [side * 0.185, 0, 1.46, 0.014],
        [side * 0.17, -0.12, 1.34, 0.014],
        [side * 0.14, -0.165, 1.2, 0.014],
      ],
      color,
      6,
    ),
  )
