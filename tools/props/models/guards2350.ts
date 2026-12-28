import { box, type Color, cyl, oval, spread, tube } from '../kit.ts'
import type { Part } from '../mesh.ts'
import { loft } from '../organic.ts'
import { person } from '../person.ts'
import { halo } from '../rings.ts'
import { coilPistol, collar, pulseCarbine, type Row, redrawn, shell, visor, worn } from '../suits.ts'

// The Earth Alliance is square: flat crowns, shoulder plates, box packs. The Tharsis Republic is round: domes, shoulder balls, bottles.
// A suit is a closed helmet and an air pack; without one, a head or a cap and light clothes.

const squareHelmet = (color: Color, ridge: Color, glass: Color) => {
  const rows: Row[] = [
    [1.43, 0.15, 0.15, 0],
    [1.52, 0.205, 0.21, 0],
    [1.72, 0.205, 0.21, 0],
    [1.775, 0.15, 0.155, 0],
    [1.778, 0.02, 0.02, 0],
  ]
  return worn([
    shell(rows, color, 8),
    visor(
      [
        [1.55, 0.214, 0.219, 68],
        [1.645, 0.214, 0.219, 68],
      ],
      glass,
      3,
    ),
    box(0, 0.01, 1.775, 0.07, 0.3, 0.04, ridge),
  ])
}

const roundHelmet = (color: Color, trim: Color) => {
  const rows: Row[] = [
    [1.43, 0.13, 0.13, 0],
    [1.5, 0.185, 0.19, 0],
    [1.6, 0.21, 0.215, 0],
    [1.7, 0.185, 0.19, 0],
    [1.765, 0.12, 0.125, 0],
    [1.79, 0.02, 0.02, 0],
  ]
  return worn([
    shell(rows, color, 14),
    tube(0, -0.212, 1.59, 0.092, 0.03, trim, 'Y', 12),
    tube(0, -0.229, 1.59, 0.07, 0.012, 'glass', 'Y', 12),
    ...spread([-0.212, 0.212], (x) => tube(x, 0.01, 1.57, 0.062, 0.045, trim, 'X', 10)),
  ])
}

const shoulderPlates = (color: Color, edge: Color) =>
  spread([-0.235, 0.235], (x) => [box(x, 0, 1.385, 0.17, 0.21, 0.065, color), box(x, 0, 1.45, 0.13, 0.17, 0.012, edge)])

const shoulderDomes = (color: Color) =>
  spread([-0.228, 0.228], (x) => [cyl(x, 0, 1.35, 0.105, 0.06, color, 10, 0.095), cyl(x, 0, 1.41, 0.095, 0.045, color, 10, 0.045)])

const boxPack = (color: Color, edge: Color): Part[] => [
  box(0, 0.24, 0.93, 0.36, 0.19, 0.57, color),
  box(0, 0.24, 1.5, 0.28, 0.15, 0.035, edge),
  ...spread([-0.11, 0.11], (x) => box(x, 0.342, 1, 0.045, 0.014, 0.44, edge)),
  box(0, 0.345, 1.36, 0.08, 0.012, 0.06, 'lamp'),
]

const bottlePack = (color: Color, cap: Color): Part[] => [
  box(0, 0.19, 0.98, 0.2, 0.11, 0.36, 'black'),
  ...spread([-0.11, 0.11], (x) => [
    cyl(x, 0.29, 0.9, 0.095, 0.52, color, 10),
    cyl(x, 0.29, 1.42, 0.095, 0.07, cap, 10, 0.045),
    cyl(x, 0.29, 0.86, 0.075, 0.04, cap, 10),
  ]),
  box(0, 0.262, 1.2, 0.07, 0.05, 0.07, 'lamp'),
]

const armed = (parts: Part[]) => redrawn(parts, 'pistol', coilPistol)

const alliance = { coat: 'white', trousers: 'field_grey' } as const

export const guardAllianceSuit2350 = () =>
  armed(
    person({
      ...alliance,
      hands: 'black',
      kneePads: 'navy',
      hat: squareHelmet('white', 'navy', 'navy'),
      gear: [
        ...collar('navy', 'white', 1.15),
        ...shoulderPlates('navy', 'white'),
        box(0, -0.13, 1.03, 0.3, 0.08, 0.3, 'navy'),
        box(0, -0.178, 1.24, 0.22, 0.014, 0.035, 'lamp'),
        ...boxPack('navy', 'white'),
      ],
      rifle: pulseCarbine,
    }),
  )

// Square shoulder boards and a flat cap with a peak.
const flatCap = (crown: Color, band: Color) =>
  worn([
    box(0, 0.005, 1.67, 0.215, 0.235, 0.045, band),
    box(0, 0.005, 1.715, 0.225, 0.245, 0.03, crown, [0.9, 0.9]),
    box(0, -0.165, 1.67, 0.17, 0.11, 0.016, 'black'),
  ])

export const guardAlliance2350 = () =>
  armed(
    person({
      ...alliance,
      hair: 'wood_dark',
      hat: flatCap('navy', 'white'),
      gear: [
        ...spread([-0.19, 0.19], (x) => box(x, 0, 1.39, 0.13, 0.14, 0.03, 'navy')),
        box(0, -0.146, 1.08, 0.05, 0.016, 0.3, 'navy'),
        ...spread([-0.1, 0.1], (x) => box(x, -0.148, 1.2, 0.08, 0.014, 0.05, 'navy')),
        box(0.19, 0.04, 0.76, 0.08, 0.16, 0.16, 'navy'),
      ],
      rifle: pulseCarbine,
    }),
  )

const tharsis = { coat: 'red', trousers: 'black' } as const

export const guardTharsisSuit2350 = () =>
  armed(
    person({
      ...tharsis,
      hands: 'black',
      kneePads: 'cream',
      hat: roundHelmet('cream', 'copper'),
      gear: [
        ...collar('cream', 'copper', 1.15),
        ...shoulderDomes('cream'),
        oval(0, -0.11, 1.05, 0.14, 0.07, 0.22, 'cream', 0.85),
        tube(0, -0.19, 1.16, 0.045, 0.025, 'lamp', 'Y', 10),
        ...bottlePack('cream', 'copper'),
      ],
      rifle: pulseCarbine,
    }),
  )

export const guardTharsis2350 = () =>
  armed(
    person({
      coat: 'cream',
      trousers: 'red',
      hair: 'black',
      // Bare-headed, a band around the hair.
      hat: worn([oval(0, 0.008, 1.66, 0.128, 0.138, 0.03, 'red', 0.96, 12), box(0.02, 0.15, 1.6, 0.05, 0.03, 0.09, 'red')]),
      gear: [
        // A scarf, and the hood it falls into on the back.
        loft(
          [
            [1.36, 0.14, 0.125],
            [1.415, 0.11, 0.105],
            [1.45, 0.075, 0.08],
          ],
          'red',
          12,
        ),
        oval(0, 0.15, 1.2, 0.13, 0.085, 0.16, 'red', 0.65),
        box(0, -0.148, 1.02, 0.34, 0.016, 0.075, 'wood_dark'),
        box(0.09, -0.156, 1.02, 0.07, 0.014, 0.09, 'copper'),
        oval(0, 0, 0.92, 0.172, 0.132, 0.06, 'wood_dark'),
      ],
      rifle: pulseCarbine,
    }),
  )

// Officers wear a long coat and carry only a pistol.
const boards = (color: Color) =>
  spread([-0.215, 0.215], (x) => [
    box(x, 0, 1.4, 0.16, 0.13, 0.035, color),
    ...spread([-0.05, 0, 0.05], (y) => box(x * 1.36, y, 1.34, 0.03, 0.03, 0.06, color)),
  ])

export const officerAllianceSuit2350 = () =>
  armed(
    person({
      coat: 'navy',
      trousers: 'black',
      hands: 'white',
      long: true,
      hat: [
        ...squareHelmet('white', 'gold', 'gold'),
        // A tall crest, seen from above and afar.
        ...worn([box(0, 0.03, 1.81, 0.05, 0.3, 0.13, 'gold', [1, 0.6]), box(0, 0.03, 1.94, 0.052, 0.18, 0.02, 'lamp')]),
      ],
      gear: [
        ...collar('gold', 'navy', 1.15),
        ...boards('gold'),
        box(0, -0.148, 1.1, 0.04, 0.02, 0.28, 'gold'),
        oval(0, 0, 0.94, 0.176, 0.136, 0.05, 'white'),
        box(0, 0.19, 1.02, 0.26, 0.11, 0.38, 'white'),
        box(0, 0.25, 1.3, 0.07, 0.014, 0.05, 'lamp'),
      ],
    }),
  )

export const officerAlliance2350 = () =>
  armed(
    person({
      coat: 'navy',
      trousers: 'black',
      hair: 'black',
      moustache: true,
      long: true,
      hat: worn([
        box(0, 0.005, 1.665, 0.22, 0.24, 0.05, 'gold'),
        box(0, 0.005, 1.715, 0.23, 0.25, 0.085, 'white', [1.16, 1.12]),
        box(0, -0.165, 1.665, 0.18, 0.11, 0.016, 'black'),
        box(0, -0.135, 1.725, 0.05, 0.016, 0.05, 'gold'),
      ]),
      gear: [
        ...boards('gold'),
        box(0, -0.148, 1.1, 0.04, 0.02, 0.28, 'gold'),
        box(-0.1, -0.15, 1.22, 0.07, 0.016, 0.035, 'white'),
        oval(0, 0, 0.94, 0.176, 0.136, 0.05, 'white'),
      ],
    }),
  )

// A short round mantle over both shoulders.
const mantle = (color: Color, edge: Color) => [
  loft(
    [
      [1.19, 0.315, 0.175, 0, 0.012],
      [1.225, 0.31, 0.172, 0, 0.012],
    ],
    edge,
    14,
  ),
  loft(
    [
      [1.225, 0.303, 0.167, 0, 0.012],
      [1.34, 0.29, 0.15, 0, 0.008],
      [1.42, 0.2, 0.12],
      [1.455, 0.1, 0.09],
    ],
    color,
    14,
  ),
]

export const officerTharsisSuit2350 = () =>
  armed(
    person({
      coat: 'black',
      trousers: 'red',
      hands: 'cream',
      long: true,
      hat: [
        ...roundHelmet('red', 'gold'),
        // A ring of aerials over the helmet.
        ...worn([
          ...halo(0, 0.02, 1.9, 0.17, 0.028, 'gold', 'Z', 14),
          ...spread([-0.11, 0.11], (x) => box(x, 0.11, 1.68, 0.025, 0.025, 0.22, 'gold')),
        ]),
      ],
      gear: [...mantle('cream', 'gold'), box(0, 0.22, 1, 0.2, 0.11, 0.24, 'black'), box(0, -0.188, 1.29, 0.06, 0.018, 0.06, 'lamp')],
    }),
  )

export const officerTharsis2350 = () =>
  armed(
    person({
      coat: 'black',
      trousers: 'red',
      hair: 'copper',
      long: true,
      // A wide soft cap, fallen to one side.
      hat: worn([
        oval(0.01, 0, 1.665, 0.135, 0.145, 0.035, 'gold', 1, 12),
        oval(0.05, 0, 1.7, 0.19, 0.2, 0.05, 'red', 1.1, 12),
        oval(0.085, 0, 1.75, 0.2, 0.21, 0.035, 'red', 0.55, 12),
        box(-0.05, -0.14, 1.672, 0.045, 0.02, 0.045, 'lamp'),
      ]),
      gear: [...mantle('cream', 'gold'), box(0, -0.172, 1.25, 0.05, 0.016, 0.1, 'gold')],
    }),
  )
