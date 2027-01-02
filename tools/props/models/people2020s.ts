import {
  beanie,
  beret,
  bushHat,
  combatHelmet,
  DESERT,
  divingMask,
  earrings,
  glasses,
  goggles,
  headband,
  headset,
  hoses,
  neckline,
  nightVision,
  openCollar,
  shades,
  soldierHelmet,
  turtleneck,
} from '../gear.ts'
import { buckledHarness, buttons, chestRig, grenade, plateCarrier, pliers, pouch, radio, strappedKnife, vest } from '../harness.ts'
import { box, shift } from '../kit.ts'
import { person } from '../person.ts'
import { carbine, sniperRifle } from '../rifles.ts'
import { womanChest } from '../trunk.ts'

export const infiltrator2020s = () =>
  person({
    coat: 'leaf_dark',
    trousers: 'black',
    hands: 'black',
    hair: 'hair',
    look: { mood: 'stern', warPaint: true },
    hat: [...beanie('charcoal'), ...nightVision()],
    kneePads: 'iron',
    gear: [
      turtleneck('charcoal'),
      ...chestRig('black'),
      box(0, 0.2, 0.96, 0.24, 0.1, 0.3, 'black'),
      box(0.08, 0.255, 1.18, 0.04, 0.01, 0.03, 'screen'),
    ],
    knife: true,
  })
export const marksman2020s = () =>
  person({
    coat: 'sand',
    trousers: 'khaki',
    hands: 'black',
    hat: [...bushHat(DESERT, 'olive_dark'), ...headset('olive')],
    hair: 'wood_dark',
    hairdo: 'shaggy',
    look: { mood: 'stern', eyepatch: true, beard: 'full' },
    kneePads: 'olive_dark',
    gear: [
      neckline('olive'),
      ...openCollar('sand'),
      ...plateCarrier('olive', 'olive_dark'),
      ...radio(-34, 1.18),
      box(0, 0.22, 0.9, 0.3, 0.12, 0.4, 'khaki'),
    ],
    rifle: sniperRifle,
  })
export const sapper2020s = () =>
  person({
    coat: 'olive_dark',
    trousers: 'olive_dark',
    hands: 'black',
    hat: [...soldierHelmet(DESERT), ...goggles()],
    hair: 'hair',
    look: { jaw: 1.14, mood: 'grin', beard: 'stubble', cigar: true, chinStrap: true },
    kneePads: 'orange',
    gear: [
      ...vest('orange', 'black'),
      ...pouch(-12, 1, 'black'),
      ...pouch(20, 1, 'black'),
      ...pliers(-33, 1.245),
      ...grenade(22, 1.24),
      ...grenade(38, 1.23),
      neckline('khaki'),
      ...openCollar('olive'),
      box(0, 0.24, 0.84, 0.36, 0.17, 0.46, 'black'),
      box(0, 0.33, 1.16, 0.26, 0.02, 0.04, 'orange'),
      box(0.1, 0.33, 0.95, 0.05, 0.02, 0.05, 'alert'),
    ],
  })
export const diver2020s = () =>
  person({
    coat: 'iron',
    trousers: 'black',
    hands: 'black',
    hat: [],
    hair: 'hair',
    hairdo: 'wet',
    look: { mood: 'stern', jaw: 1.05, beard: 'stubble', iris: 'blue' },
    gear: [
      turtleneck('black'),
      ...divingMask('black'),
      ...hoses('black'),
      box(0, 0.2, 0.84, 0.32, 0.18, 0.5, 'black', [0.85, 0.8]),
      ...buckledHarness('yellow'),
      ...strappedKnife(45, 1.2, 'yellow'),
      box(-0.06, -0.16, 1.02, 0.07, 0.04, 0.07, 'black'),
      box(-0.06, -0.182, 1.032, 0.05, 0.006, 0.046, 'screen'),
    ],
  })
export const spy2020s = () =>
  person({
    coat: 'navy',
    trousers: 'navy',
    // Her sunglasses pushed up in her hair.
    hat: [...shift(shades(), 0, 0, 0.1), ...earrings(), box(0.13, 0, 1.47, 0.02, 0.03, 0.04, 'screen')],
    hair: 'hair',
    hairdo: 'bob',
    woman: true,
    gear: [
      neckline('skin_shade'),
      ...openCollar('charcoal'),
      ...buttons('charcoal', womanChest),
      box(0.085, -0.158, 1.15, 0.045, 0.012, 0.06, 'cream'),
      box(0.085, -0.16, 1.21, 0.045, 0.014, 0.012, 'red'),
      box(-0.17, 0.03, 0.84, 0.05, 0.09, 0.14, 'black'),
    ],
  })
export const technician2020s = () =>
  person({
    coat: 'iron',
    trousers: 'blue',
    boots: 'white',
    hat: [...glasses(), ...headset('blue'), headband()],
    hair: 'hair',
    hairdo: 'spiky',
    look: { mood: 'smile' },
    gear: [
      neckline('white'),
      ...openCollar('blue'),
      ...vest('khaki', 'black'),
      ...radio(33, 1.19),
      ...pliers(-36, 1.25),
      box(0, 0.21, 0.88, 0.32, 0.16, 0.44, 'black'),
      box(0, 0.295, 1.02, 0.14, 0.01, 0.1, 'screen'),
      box(0, -0.165, 1.02, 0.24, 0.03, 0.17, 'black'),
      box(0, -0.183, 1.035, 0.2, 0.01, 0.14, 'screen'),
    ],
  })

export const guard2020s = () =>
  person({
    coat: 'iron',
    trousers: 'iron',
    hair: 'hair',
    look: { mood: 'stern' },
    hat: [...combatHelmet('black'), box(0, -0.13, 1.5, 0.2, 0.04, 0.07, 'glass')],
    hands: 'black',
    kneePads: 'black',
    gear: [...openCollar('iron'), ...plateCarrier('navy', 'black')],
    rifle: carbine,
  })
export const officer2020s = () =>
  person({
    coat: 'white',
    trousers: 'black',
    hat: [...beret('red'), ...shades(), ...headset()],
    hair: 'black',
    gear: [...plateCarrier('black', 'iron'), ...openCollar('white'), ...radio(-34, 1.18)],
  })

export const handler2020s = () =>
  person({
    coat: 'olive_dark',
    trousers: 'charcoal',
    hands: 'wood_dark',
    hat: [...headset('black')],
    hair: 'wood_dark',
    look: { mood: 'smile', beard: 'stubble' },
    gear: [
      neckline('khaki'),
      ...openCollar('olive_dark'),
      ...chestRig('olive'),
      box(0.23, 0, 0.78, 0.14, 0.24, 0.24, 'wood'),
      box(0.23, 0, 1.02, 0.14, 0.24, 0.03, 'red'),
    ],
  })
