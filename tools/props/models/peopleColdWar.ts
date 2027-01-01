import {
  beanie,
  beret,
  bushHat,
  cap,
  divingMask,
  earrings,
  glasses,
  goggles,
  headband,
  headset,
  hoses,
  neckline,
  openCollar,
  soldierHelmet,
  turtleneck,
  ushanka,
  WOODLAND,
} from '../gear.ts'
import {
  bandolier,
  buckledHarness,
  buttons,
  chestPockets,
  chestRig,
  grenade,
  pliers,
  pouch,
  shoulderBoards,
  sling,
  strappedKnife,
  tie,
  vest,
} from '../harness.ts'
import { box, cyl, spread, tube } from '../kit.ts'
import { person } from '../person.ts'
import { assaultRifle, scopedRifle } from '../rifles.ts'
import { womanChest } from '../trunk.ts'

export const infiltratorColdWar = () =>
  person({
    coat: 'black',
    trousers: 'olive_dark',
    hands: 'wood_dark',
    hair: 'wood_dark',
    look: { mood: 'stern', warPaint: true },
    hat: beanie('navy'),
    gear: [
      turtleneck('charcoal'),
      ...buckledHarness('wood_dark'),
      ...strappedKnife(45, 1.27, 'wood'),
      ...pouch(-39, 1, 'wood_dark'),
      ...spread([0.92, 0.98, 1.04], (z) => cyl(0, 0.19, z, 0.13, 0.045, 'sand', 10)),
    ],
    knife: true,
  })
export const marksmanColdWar = () =>
  person({
    coat: 'leaf_dark',
    trousers: 'olive_dark',
    hat: bushHat(WOODLAND, 'wood_dark'),
    hair: 'wood_dark',
    hairdo: 'shaggy',
    look: { mood: 'stern', eyepatch: true, beard: 'full' },
    gear: [
      neckline('khaki'),
      ...openCollar('leaf_dark'),
      ...chestPockets('leaf_dark'),
      ...bandolier('khaki'),
      ...sling('wood_dark'),
      tube(0, 0.18, 1.28, 0.08, 0.38, 'olive', 'X', 8),
    ],
    rifle: scopedRifle,
  })
export const sapperColdWar = () =>
  person({
    coat: 'khaki',
    trousers: 'olive_dark',
    hands: 'wood_dark',
    hat: [...soldierHelmet(WOODLAND), ...goggles()],
    hair: 'hair',
    look: { jaw: 1.14, mood: 'grin', beard: 'stubble', cigar: true, chinStrap: true },
    gear: [
      neckline('olive_dark'),
      ...openCollar('olive'),
      ...vest('orange', 'olive'),
      ...pouch(-12, 1, 'olive'),
      ...pouch(20, 1, 'olive'),
      ...pliers(-33, 1.245),
      ...grenade(22, 1.24),
      ...grenade(38, 1.23),
      box(0, 0.23, 0.84, 0.36, 0.16, 0.46, 'olive'),
      tube(0, 0.34, 1.06, 0.13, 0.12, 'wood', 'Y', 12),
      tube(0, 0.35, 1.06, 0.1, 0.12, 'red', 'Y', 12),
    ],
  })
export const diverColdWar = () =>
  person({
    coat: 'black',
    trousers: 'black',
    hands: 'orange',
    hat: [],
    hair: 'hair',
    hairdo: 'wet',
    look: { mood: 'stern', jaw: 1.05, beard: 'stubble', iris: 'blue' },
    gear: [
      turtleneck('charcoal'),
      ...divingMask('orange'),
      ...hoses('iron'),
      ...buckledHarness('olive'),
      ...strappedKnife(45, 1.2, 'orange'),
      box(0, -0.15, 1, 0.2, 0.08, 0.14, 'olive', [0.85, 0.8]),
      ...spread([-0.09, 0.09], (x) => cyl(x, 0.2, 0.82, 0.08, 0.46, 'steel', 8)),
      ...spread([0.95, 1.18], (z) => box(0, 0.2, z, 0.36, 0.18, 0.04, 'orange')),
    ],
  })
export const spyColdWar = () =>
  person({
    coat: 'cream',
    trousers: 'black',
    hat: [...beret('red'), ...earrings()],
    hair: 'hair',
    hairdo: 'bob',
    woman: true,
    long: true,
    gear: [
      neckline('skin_shade'),
      ...openCollar('sand'),
      ...buttons('wood_dark', womanChest),
      box(0.2, 0.02, 0.76, 0.07, 0.2, 0.16, 'wood_dark'),
    ],
  })
export const technicianColdWar = () =>
  person({
    coat: 'white',
    trousers: 'iron',
    hat: [...glasses(), ...headset('iron'), headband()],
    hair: 'hair',
    hairdo: 'spiky',
    look: { mood: 'smile' },
    long: true,
    gear: [
      neckline('blue'),
      ...openCollar('cream'),
      tie('navy'),
      ...chestPockets('white'),
      ...spread([0.085, 0.105], (x) => box(x, -0.148, 1.24, 0.01, 0.012, 0.045, 'blue')),
      box(0.24, 0, 0.7, 0.1, 0.26, 0.2, 'wood_dark'),
    ],
  })

export const guardColdWar = () =>
  person({
    coat: 'khaki',
    trousers: 'khaki',
    hair: 'hair',
    look: { mood: 'stern' },
    hat: ushanka('field_grey', 'wood_dark'),
    hands: 'wood_dark',
    gear: [...openCollar('olive'), ...chestRig('olive_dark'), box(0.19, 0.06, 0.78, 0.09, 0.2, 0.2, 'olive_dark')],
    long: true,
    rifle: assaultRifle,
  })
export const officerColdWar = () =>
  person({
    coat: 'olive',
    trousers: 'navy',
    hair: 'hair',
    look: { mood: 'stern' },
    hat: [
      ...cap('olive'),
      cyl(0, 0, 1.625, 0.17, 0.03, 'red', 10),
      cyl(0, 0, 1.68, 0.21, 0.03, 'olive', 10),
      box(0, -0.18, 1.63, 0.05, 0.03, 0.05, 'gold'),
    ],
    gear: [
      neckline('cream'),
      ...openCollar('olive'),
      tie('olive_dark'),
      ...shoulderBoards('gold'),
      ...spread([-0.088, 0.088], (x) => box(x, -0.152, 1.345, 0.034, 0.014, 0.03, 'red')),
      ...spread([0.06, 0.1, 0.14], (x, i) => [
        box(x, -0.15, 1.18, 0.034, 0.02, 0.05, i % 2 ? 'blue' : 'red'),
        box(x, -0.15, 1.14, 0.03, 0.02, 0.03, 'gold'),
      ]),
    ],
    long: true,
  })

export const handlerColdWar = () =>
  person({
    coat: 'khaki',
    trousers: 'olive_dark',
    hands: 'wood_dark',
    hat: [...beret('olive_dark')],
    hair: 'wood_dark',
    look: { mood: 'smile', beard: 'stubble' },
    gear: [
      neckline('khaki'),
      ...openCollar('olive_dark'),
      ...pouch(-30, 1, 'wood_dark'),
      box(0.23, 0, 0.78, 0.14, 0.24, 0.24, 'wood'),
      box(0.23, 0, 1.02, 0.14, 0.24, 0.03, 'red'),
    ],
  })
