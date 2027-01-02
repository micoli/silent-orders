import {
  beanie,
  beret,
  bushHat,
  cap,
  DESERT,
  divingMask,
  earrings,
  glasses,
  goggles,
  headband,
  headscarf,
  headset,
  helmet,
  hoses,
  neckline,
  openCollar,
  pouches,
  soldierHelmet,
  turtleneck,
  WOODLAND,
} from '../gear.ts'
import {
  bandolier,
  buckledHarness,
  buttons,
  chestPockets,
  grenade,
  pliers,
  pouch,
  radio,
  shoulderBoards,
  sling,
  strap,
  strappedKnife,
  tie,
  vest,
  webbing,
} from '../harness.ts'
import { box, type Color, cyl, oval, spread } from '../kit.ts'
import type { Part } from '../mesh.ts'
import { person } from '../person.ts'
import { boltRifle } from '../rifles.ts'
import { chest, womanChest } from '../trunk.ts'

export const infiltrator = () =>
  person({
    coat: 'leaf_dark',
    trousers: 'black',
    hands: 'black',
    hair: 'hair',
    hat: beanie('charcoal'),
    look: { mood: 'stern', warPaint: true },
    gear: [
      turtleneck('charcoal'),
      ...buckledHarness('charcoal'),
      ...pouch(-39, 1, 'black'),
      ...strappedKnife(45, 1.27, 'wood_dark'),
      box(0.19, 0, 0.84, 0.04, 0.07, 0.2, 'black'),
    ],
    knife: true,
  })
export const marksman = () =>
  person({
    coat: 'olive',
    trousers: 'olive_dark',
    hat: bushHat(WOODLAND, 'olive_dark'),
    hair: 'wood_dark',
    hairdo: 'shaggy',
    look: { mood: 'stern', eyepatch: true, beard: 'full' },
    gear: [
      neckline('khaki'),
      ...openCollar('olive_dark'),
      ...chestPockets('olive'),
      ...bandolier(),
      ...sling('wood_dark'),
      box(0, 0.18, 0.85, 0.3, 0.12, 0.36, 'khaki'),
    ],
    rifle: boltRifle,
  })
export const sapper = () =>
  person({
    coat: 'orange',
    trousers: 'wood_dark',
    hat: [...soldierHelmet(DESERT), ...goggles()],
    hair: 'hair',
    look: { jaw: 1.14, mood: 'grin', beard: 'stubble', cigar: true, chinStrap: true },
    gear: [
      neckline('olive'),
      ...openCollar('wood_dark'),
      ...vest('khaki', 'wood_dark'),
      ...pouch(-12, 1, 'wood_dark'),
      ...pouch(20, 1, 'wood_dark'),
      ...pliers(-33, 1.245),
      ...grenade(22, 1.24),
      ...grenade(38, 1.23),
      box(0, 0.21, 0.84, 0.36, 0.18, 0.42, 'wood_dark'),
      box(0, 0.21, 1.26, 0.38, 0.2, 0.05, 'wood'),
    ],
  })
export const diver = () =>
  person({
    coat: 'navy',
    trousers: 'navy',
    hands: 'black',
    hat: [],
    hair: 'hair',
    hairdo: 'wet',
    look: { mood: 'stern', jaw: 1.05, beard: 'stubble', iris: 'blue' },
    gear: [
      ...spread([-0.09, 0.09], (x) => cyl(x, 0.2, 0.82, 0.08, 0.44, 'yellow', 8)),
      turtleneck('black'),
      ...buckledHarness('black'),
      ...strappedKnife(45, 1.2, 'wood_dark'),
      ...divingMask('iron'),
      ...hoses('black'),
    ],
  })
export const spy = () =>
  person({
    coat: 'wood_dark',
    trousers: 'black',
    hat: [...beret('charcoal'), ...earrings()],
    hair: 'hair',
    hairdo: 'bob',
    woman: true,
    long: true,
    gear: [neckline('skin_shade'), ...openCollar('black'), ...buttons('black', womanChest)],
  })
export const technician = () =>
  person({
    coat: 'blue',
    trousers: 'navy',
    hat: [...glasses(), ...headset('olive'), headband()],
    hair: 'hair',
    hairdo: 'spiky',
    look: { mood: 'smile' },
    gear: [
      neckline('white'),
      ...openCollar('navy'),
      ...vest('khaki', 'olive'),
      ...pouch(-24, 1, 'olive', 'khaki'),
      ...pouch(24, 1, 'olive', 'khaki'),
      ...radio(33, 1.19),
      ...pliers(-36, 1.25),
      box(0.24, 0, 0.7, 0.1, 0.26, 0.2, 'red'),
    ],
  })

export const handler = () =>
  person({
    coat: 'olive',
    trousers: 'wood_dark',
    hands: 'wood_dark',
    hair: 'wood_dark',
    hat: cap('olive_dark'),
    look: { mood: 'smile', beard: 'stubble' },
    gear: [
      neckline('khaki'),
      ...openCollar('olive_dark'),
      ...webbing('wood_dark'),
      ...pouch(-30, 1, 'wood_dark'),
      box(0.23, 0, 0.78, 0.14, 0.24, 0.24, 'wood'),
      box(0.23, 0, 1.02, 0.14, 0.24, 0.03, 'red'),
    ],
  })

export const guard1943 = () =>
  person({
    coat: 'field_grey',
    trousers: 'field_grey',
    hair: 'hair',
    look: { mood: 'stern' },
    hat: helmet('olive_dark'),
    gear: [...openCollar('olive_dark'), ...webbing('wood_dark'), ...pouches('wood_dark')],
    rifle: boltRifle,
  })
export const officer1943 = () =>
  person({
    coat: 'field_grey',
    trousers: 'olive_dark',
    hair: 'hair',
    hat: cap('field_grey'),
    long: true,
    moustache: true,
    gear: [
      ...openCollar('olive_dark'),
      ...chestPockets('field_grey'),
      ...buttons('gold'),
      ...shoulderBoards('red'),
      box(0.09, -0.158, 1.19, 0.03, 0.012, 0.04, 'black'),
    ],
  })

export const ambassador = () =>
  person({
    coat: 'black',
    trousers: 'black',
    hair: 'iron',
    hat: [cyl(0, 0, 1.6, 0.2, 0.025, 'black', 12), cyl(0, 0, 1.62, 0.13, 0.17, 'black', 12)],
    gear: [neckline('white'), ...openCollar('charcoal'), tie('red'), box(-0.1, -0.148, 1.22, 0.04, 0.02, 0.04, 'gold')],
    long: true,
    moustache: true,
  })
export const banker = () =>
  person({
    coat: 'field_grey',
    trousers: 'field_grey',
    hair: 'black',
    hat: [cyl(0, 0, 1.59, 0.17, 0.025, 'iron', 12), oval(0, 0, 1.61, 0.125, 0.135, 0.11, 'iron', 0.55)],
    gear: [neckline('white'), ...openCollar('field_grey'), tie('navy'), box(0.27, 0, 0.56, 0.08, 0.3, 0.2, 'wood_dark')],
  })
export const captive = () =>
  person({
    coat: 'khaki',
    trousers: 'wood_dark',
    hair: 'wood_dark',
    hat: [],
    gear: [neckline('cream'), ...openCollar('khaki'), ...chestPockets('khaki')],
  })
export const resistant = () =>
  person({
    coat: 'wood',
    trousers: 'navy',
    hair: 'black',
    hat: beret('black'),
    gear: [neckline('cream'), ...openCollar('wood_dark'), ...buttons('wood_dark'), strap([26, 1.2], [44, 1.2], 'red', 0.03, 0.008)],
  })
export const airman = () =>
  person({
    coat: 'wood_dark',
    trousers: 'navy',
    hair: 'copper',
    hat: [],
    gear: [neckline('cream'), ...openCollar('sand'), ...chestPockets('wood_dark'), strap([26, 1.2], [44, 1.2], 'cream', 0.05, 0.008)],
  })
// One drawing for each member of a group in turn, so that a file is not one coat repeated.
const civilian = (coat: Color, trousers: Color, hair: Color, hat: Color, woman = false) =>
  person({
    coat,
    trousers,
    hair,
    woman,
    hat: woman ? [headscarf(hat)] : [cyl(0, 0, 1.59, 0.18, 0.025, hat, 12), oval(0, 0, 1.61, 0.125, 0.135, 0.1, hat, 0.8)],
    gear: [
      neckline('cream'),
      ...openCollar(coat),
      ...buttons('wood_dark', woman ? womanChest : chest),
      box(-0.3, 0, 0.6, 0.14, 0.26, 0.2, 'khaki', [0.8, 0.7]),
      box(-0.3, 0, 0.8, 0.05, 0.08, 0.06, 'sand'),
    ],
    long: true,
  })
export const deportee = () => civilian('wood', 'navy', 'wood_dark', 'wood_dark')
export const deportee2 = () => civilian('red', 'black', 'black', 'red', true)
export const deportee3 = () => civilian('navy', 'wood_dark', 'iron', 'black')
export const deportee4 = () => civilian('sand', 'wood_dark', 'copper', 'blue', true)

export const mourner = () => civilian('black', 'black', 'iron', 'black')
export const mourner2 = () => civilian('charcoal', 'black', 'wood_dark', 'black', true)
export const mourner3 = () => civilian('navy', 'charcoal', 'copper', 'charcoal')

const prisoner = (coat: Color, trousers: Color, hair: Color, hat: Part[], beard: 'full' | 'stubble') =>
  person({
    coat,
    trousers,
    hands: 'skin_shade',
    hair,
    hat,
    look: { mood: 'stern', beard },
    gear: [neckline('skin_shade'), ...openCollar(coat), box(0.22, 0, 0.72, 0.08, 0.12, 0.14, 'iron')],
  })
export const prisonerOfWar = () => prisoner('khaki', 'khaki', 'wood_dark', [], 'full')
export const prisonerOfWar2 = () => prisoner('sand', 'olive_dark', 'black', beanie('olive_dark'), 'stubble')
export const prisonerOfWar3 = () => prisoner('olive', 'khaki', 'iron', [], 'full')
export const prisonerOfWar4 = () => prisoner('wood_light', 'khaki', 'copper', cap('khaki'), 'stubble')

const abroad = (coat: Color, trousers: Color, hair: Color, gear: Part[], woman = false, hat: Part[] = []) =>
  person({
    coat,
    trousers,
    hair,
    woman,
    hat,
    gear: [neckline('skin_shade'), ...openCollar(coat), ...gear],
  })
// A nurse, an engineer, a patient in pyjamas and a second nurse.
export const expatriate = () =>
  abroad('white', 'white', 'copper', [...buttons('iron', womanChest), box(0.1, -0.158, 1.2, 0.07, 0.012, 0.07, 'red')], true)
export const expatriate2 = () => abroad('sand', 'khaki', 'wood_dark', [...chestPockets('sand')], false, cap('khaki'))
export const expatriate3 = () => abroad('blue', 'blue', 'iron', [...buttons('white')])
export const expatriate4 = () => abroad('white', 'navy', 'black', [...buttons('iron', womanChest)], true, [headscarf('white')])
