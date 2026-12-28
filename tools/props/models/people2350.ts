import { box, cyl, oval, spread, tube } from '../kit.ts'
import type { Part } from '../mesh.ts'
import { limb, loft } from '../organic.ts'
import { person } from '../person.ts'
import { halo } from '../rings.ts'
import { added, coilPistol, collar, type Row, railgun, redrawn, rim, shell, visor, worn } from '../suits.ts'

// The six wear light suits: a collar each, and a head open enough for the face to show.

const snugHood: Row[] = [
  [1.43, 0.11, 0.11, 75, 0.005],
  [1.52, 0.14, 0.148, 60],
  [1.6, 0.147, 0.156, 58],
  [1.68, 0.132, 0.14, 50],
  [1.73, 0.095, 0.1, 25],
  [1.748, 0.02, 0.022, 0],
]

// Magnetic soles wider than the boots.
const magneticBoots = (parts: readonly Part[]) =>
  (
    [
      ['foot-right', -0.092],
      ['foot-left', 0.092],
    ] as const
  ).reduce<Part[]>(
    (drawn, [foot, x]) =>
      added(drawn, foot, [box(x, -0.045, 0.03, 0.14, 0.26, 0.035, 'iron'), box(x, -0.045, 0.07, 0.156, 0.05, 0.018, 'screen')]),
    [...parts],
  )

export const infiltrator2350 = () =>
  redrawn(
    magneticBoots(
      person({
        coat: 'leaf_dark',
        trousers: 'black',
        hands: 'black',
        boots: 'iron',
        hat: worn([
          shell(snugHood, 'black'),
          rim(snugHood, 'leaf'),
          visor(
            [
              [1.645, 0.147, 0.158, 56],
              [1.695, 0.128, 0.14, 50],
            ],
            'glass',
          ),
        ]),
        kneePads: 'iron',
        gear: [
          ...collar('black', 'leaf'),
          ...spread([-0.222, 0.222], (x) => [oval(x, 0, 1.392, 0.066, 0.078, 0.038, 'leaf', 0.55)]),
          box(0.19, 0, 0.82, 0.045, 0.08, 0.22, 'black'),
          ...spread([-0.085, 0.085], (x) => box(x, -0.148, 1, 0.035, 0.02, 0.32, 'black')),
          // What cuts radios.
          box(0.07, -0.168, 1.13, 0.1, 0.045, 0.12, 'iron'),
          cyl(0.1, -0.17, 1.25, 0.008, 0.13, 'steel', 5),
          box(0.05, -0.195, 1.19, 0.026, 0.008, 0.026, 'alert'),
          box(0, 0.175, 1.03, 0.16, 0.07, 0.24, 'black', [0.8, 0.8]),
        ],
        knife: true,
      }),
    ),
    'pistol',
    coilPistol,
  )

const sharpHood: Row[] = [
  [1.42, 0.13, 0.125, 72, 0.01],
  [1.52, 0.158, 0.165, 58],
  [1.6, 0.165, 0.172, 56],
  [1.69, 0.15, 0.165, 46, -0.005],
  [1.75, 0.09, 0.12, 0, 0.01],
  [1.765, 0.02, 0.03, 0, 0.04],
]

// A half cloak over the left shoulder and down the back.
const cloak = () => [
  loft(
    [
      [0.66, 0.2, 0.025, 0.11, 0.23],
      [1.05, 0.19, 0.035, 0.11, 0.19],
      [1.34, 0.17, 0.06, 0.12, 0.11],
      [1.43, 0.13, 0.09, 0.14, 0.02],
      [1.455, 0.06, 0.06, 0.16, 0],
    ],
    'olive',
    10,
  ),
  box(0.11, 0.232, 0.66, 0.4, 0.052, 0.035, 'sand'),
]

export const marksman2350 = () =>
  redrawn(
    person({
      coat: 'olive',
      trousers: 'olive_dark',
      hands: 'black',
      hair: 'wood',
      hat: worn([
        shell(sharpHood, 'olive_dark'),
        rim(sharpHood, 'sand'),
        // The eyepiece tied to the sight of the railgun.
        tube(-0.052, -0.14, 1.585, 0.034, 0.05, 'iron', 'Y', 8),
        tube(-0.052, -0.167, 1.585, 0.022, 0.006, 'screen', 'Y', 8),
        box(-0.11, -0.085, 1.572, 0.07, 0.1, 0.026, 'iron'),
      ]),
      kneePads: 'olive_dark',
      gear: [...collar('olive_dark', 'sand'), ...cloak(), box(-0.08, 0.18, 0.95, 0.14, 0.09, 0.3, 'khaki')],
      rifle: railgun,
    }),
    'pistol',
    coilPistol,
  )

const hardHat: Row[] = [
  [1.45, 0.14, 0.14, 70, 0.01],
  [1.54, 0.17, 0.178, 62],
  [1.64, 0.178, 0.185, 60],
  [1.72, 0.156, 0.165, 40],
  [1.775, 0.1, 0.105, 0],
  [1.79, 0.02, 0.02, 0],
]

export const sapper2350 = () =>
  redrawn(
    person({
      coat: 'orange',
      trousers: 'wood_dark',
      hands: 'black',
      hat: worn([
        shell(hardHat, 'yellow'),
        rim(hardHat, 'black', 0.02),
        box(0, 0.01, 1.775, 0.06, 0.24, 0.035, 'black', [0.7, 0.8]),
        box(0, -0.172, 1.72, 0.09, 0.05, 0.055, 'iron'),
        box(0, -0.2, 1.73, 0.06, 0.008, 0.035, 'lamp'),
      ]),
      kneePads: 'yellow',
      gear: [
        ...collar('black', 'yellow', 1.1),
        ...spread([-0.215, 0.215], (x) => [oval(x, 0, 1.385, 0.095, 0.11, 0.075, 'yellow', 0.65)]),
        box(0, -0.13, 1.06, 0.27, 0.07, 0.24, 'black'),
        box(0, -0.172, 1.2, 0.2, 0.014, 0.04, 'yellow'),
        box(0, 0.24, 0.86, 0.4, 0.2, 0.46, 'wood_dark'),
        // Charges strapped on top.
        ...spread([1.36, 1.46], (z, i) => [
          tube(0, 0.22 + i * 0.04, z, 0.055, 0.46, 'yellow', 'X', 8),
          ...spread([-0.14, 0.14], (x) => tube(x, 0.22 + i * 0.04, z, 0.06, 0.035, 'black', 'X', 8)),
        ]),
        box(0, 0.346, 1.1, 0.07, 0.014, 0.07, 'alert'),
      ],
    }),
    'pistol',
    coilPistol,
  )

const bowl: Row[] = [
  [1.43, 0.14, 0.14, 62, 0.01],
  [1.5, 0.172, 0.178, 56],
  [1.6, 0.186, 0.19, 56],
  [1.69, 0.167, 0.172, 50],
  [1.755, 0.11, 0.115, 0],
  [1.775, 0.02, 0.02, 0],
]

// A thruster pod beside each shoulder blade, its nozzle below.
const thrusters = () => [
  box(0, 0.19, 0.95, 0.22, 0.14, 0.42, 'navy'),
  box(0, 0.268, 1.05, 0.1, 0.014, 0.18, 'yellow'),
  ...spread([-1, 1], (side) => [
    cyl(side * 0.27, 0.22, 0.92, 0.095, 0.44, 'yellow', 10),
    cyl(side * 0.27, 0.22, 1.36, 0.095, 0.08, 'yellow', 10, 0.04),
    cyl(side * 0.27, 0.22, 0.82, 0.105, 0.1, 'black', 10, 0.06),
    cyl(side * 0.27, 0.22, 0.8, 0.065, 0.02, 'screen', 8),
    box(side * 0.14, 0.2, 1.12, 0.1, 0.07, 0.09, 'iron'),
    box(side * 0.42, 0.22, 0.94, 0.1, 0.025, 0.24, 'navy', [0.5, 1]),
  ]),
]

export const diver2350 = () =>
  redrawn(
    person({
      coat: 'navy',
      trousers: 'navy',
      hands: 'black',
      hat: worn([shell(bowl, 'navy'), rim(bowl, 'yellow', 0.024)]),
      kneePads: 'yellow',
      gear: [
        ...collar('yellow', 'steel'),
        ...thrusters(),
        ...spread([-0.085, 0.085], (x) => box(x, -0.148, 1, 0.04, 0.02, 0.3, 'yellow')),
        box(0, -0.162, 1.02, 0.1, 0.035, 0.07, 'screen'),
      ],
    }),
    'pistol',
    coilPistol,
  )

export const spy2350 = () =>
  redrawn(
    person({
      coat: 'wood_dark',
      trousers: 'black',
      hands: 'black',
      hair: 'copper',
      woman: true,
      long: true,
      hat: worn([
        // A clear visor: only its frame shows.
        ...halo(0, -0.095, 1.56, 0.148, 0.012, 'steel', 'Y', 14),
        ...spread([-0.14, 0.14], (x) => [box(x, -0.04, 1.535, 0.025, 0.11, 0.05, 'steel'), box(x, 0.02, 1.53, 0.035, 0.05, 0.065, 'red')]),
      ]),
      gear: [
        // A tall collar behind the head.
        shell(
          [
            [1.37, 0.17, 0.13, 70, 0.01],
            [1.5, 0.2, 0.16, 95, 0.02],
            [1.58, 0.2, 0.165, 115, 0.03],
          ],
          'red',
          10,
        ),
        ...collar('red', 'steel', 0.85),
        oval(0, 0, 0.98, 0.15, 0.115, 0.05, 'red'),
        // Light shoulders, for the dark of her coat not to be lost on the ground.
        ...spread([-0.212, 0.212], (x) => [oval(x, 0, 1.385, 0.07, 0.085, 0.045, 'cream', 0.5)]),
        box(0.04, -0.15, 1.15, 0.035, 0.025, 0.22, 'red'),
        box(-0.17, 0.02, 0.86, 0.05, 0.1, 0.13, 'black'),
      ],
    }),
    'pistol',
    coilPistol,
  )

const halfHelmet: Row[] = [
  [1.6, 0.146, 0.156, 72],
  [1.67, 0.14, 0.15, 55],
  [1.73, 0.1, 0.11, 0],
  [1.748, 0.02, 0.02, 0],
]

// Worn on the left forearm, where it is read and typed on.
const tablet = () => [
  box(0.222, -0.072, 0.83, 0.13, 0.035, 0.21, 'black'),
  box(0.222, -0.093, 0.845, 0.105, 0.008, 0.18, 'screen'),
  box(0.222, -0.045, 0.86, 0.085, 0.03, 0.14, 'iron'),
]

export const technician2350 = () =>
  redrawn(
    added(
      person({
        coat: 'blue',
        trousers: 'navy',
        hands: 'black',
        hair: 'black',
        hat: worn([
          shell(halfHelmet, 'blue'),
          rim(halfHelmet, 'white'),
          // Goggles pushed up.
          ...spread([-0.048, 0.048], (x) => [
            box(x, -0.14, 1.668, 0.07, 0.03, 0.045, 'black'),
            box(x, -0.158, 1.676, 0.048, 0.008, 0.028, 'glass'),
          ]),
          ...spread([-0.148, 0.148], (x) => box(x, 0.01, 1.51, 0.04, 0.08, 0.1, 'white')),
          box(0.09, -0.13, 1.475, 0.1, 0.02, 0.018, 'white'),
        ]),
        gear: [
          ...collar('white', 'blue'),
          box(0, 0.21, 0.9, 0.32, 0.17, 0.42, 'white'),
          box(0, 0.3, 1.02, 0.16, 0.014, 0.2, 'blue'),
          // The aerial, which stands well above the head.
          limb(
            [
              [-0.13, 0.22, 1.3, 0.018],
              [-0.17, 0.23, 1.94, 0.012],
            ],
            'steel',
            5,
          ),
          box(-0.17, 0.23, 1.93, 0.05, 0.05, 0.05, 'screen'),
          box(0.24, 0, 0.7, 0.1, 0.22, 0.18, 'red'),
        ],
      }),
      'forearm-left',
      tablet(),
    ),
    'pistol',
    coilPistol,
  )
