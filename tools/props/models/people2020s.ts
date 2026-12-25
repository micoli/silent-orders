import { beret, chestRig, combatHelmet, headset, mask, nightVision, plateCarrier, shades } from '../gear.ts'
import { box, cyl, oval, spread } from '../kit.ts'
import { person } from '../person.ts'
import { carbine, sniperRifle } from '../rifles.ts'

export const infiltrator2020s = () =>
  person({
    coat: 'leaf_dark',
    trousers: 'black',
    hands: 'black',
    hat: [
      mask('black'),
      oval(0, 0, 1.555, 0.124, 0.138, 0.05, 'black'),
      oval(0, 0, 1.605, 0.124, 0.138, 0.055, 'black', 0.5),
      oval(0, 0, 1.6, 0.13, 0.144, 0.025, 'iron'),
      ...nightVision(),
    ],
    kneePads: 'iron',
    gear: [...chestRig('black'), box(0, 0.2, 0.96, 0.24, 0.1, 0.3, 'black'), box(0.08, 0.255, 1.18, 0.04, 0.01, 0.03, 'screen')],
    knife: true,
  })
export const marksman2020s = () =>
  person({
    coat: 'sand',
    trousers: 'khaki',
    hands: 'black',
    hat: [oval(0, 0, 1.57, 0.14, 0.15, 0.1, 'olive', 0.8), box(0, -0.18, 1.575, 0.2, 0.14, 0.025, 'olive'), ...headset(), shades()],
    hair: 'wood',
    kneePads: 'olive_dark',
    gear: [...plateCarrier('olive', 'olive_dark'), box(0, 0.22, 0.9, 0.3, 0.12, 0.4, 'khaki')],
    rifle: sniperRifle,
  })
export const sapper2020s = () =>
  person({
    coat: 'olive_dark',
    trousers: 'olive_dark',
    hands: 'black',
    hat: [...combatHelmet('yellow'), box(0, -0.18, 1.45, 0.25, 0.02, 0.17, 'glass', [0.95, 1])],
    kneePads: 'orange',
    gear: [
      ...plateCarrier('orange', 'black'),
      oval(0, 0, 1.33, 0.15, 0.14, 0.1, 'olive_dark', 0.85),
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
    hat: [
      oval(0, 0.01, 1.4, 0.128, 0.13, 0.08, 'black'),
      oval(0, 0.01, 1.565, 0.13, 0.142, 0.1, 'black', 0.6),
      box(0, -0.13, 1.4, 0.2, 0.06, 0.19, 'black'),
      box(0, -0.163, 1.49, 0.18, 0.01, 0.08, 'glass'),
      box(0.12, -0.12, 1.56, 0.04, 0.09, 0.04, 'lamp'),
    ],
    gear: [
      box(0, 0.2, 0.84, 0.32, 0.18, 0.5, 'black', [0.85, 0.8]),
      ...spread([-0.1, 0.1], (x) => box(x, -0.145, 1.02, 0.05, 0.03, 0.3, 'yellow')),
      box(0, -0.16, 1.02, 0.12, 0.05, 0.08, 'screen'),
    ],
  })
export const spy2020s = () =>
  person({
    coat: 'navy',
    trousers: 'navy',
    hat: [shades(), oval(0, 0.03, 1.57, 0.126, 0.13, 0.09, 'copper', 0.7), box(0.13, 0, 1.47, 0.02, 0.03, 0.04, 'screen')],
    hair: 'copper',
    woman: true,
    gear: [
      box(0, -0.15, 1.12, 0.09, 0.03, 0.24, 'white', [1.6, 1]),
      box(0.09, -0.165, 1.08, 0.06, 0.015, 0.08, 'cream'),
      box(0.09, -0.16, 1.16, 0.012, 0.015, 0.16, 'red'),
      box(-0.17, 0.03, 0.84, 0.05, 0.09, 0.14, 'black'),
    ],
  })
export const technician2020s = () =>
  person({
    coat: 'iron',
    trousers: 'blue',
    boots: 'white',
    // The cap is worn backwards.
    hat: [oval(0, 0, 1.57, 0.14, 0.15, 0.1, 'blue', 0.75), box(0, 0.17, 1.57, 0.2, 0.12, 0.025, 'blue'), ...headset()],
    hair: 'black',
    gear: [
      oval(0, 0.05, 1.34, 0.13, 0.12, 0.09, 'iron', 1.1),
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
    hat: [...combatHelmet('black'), box(0, -0.13, 1.5, 0.2, 0.04, 0.07, 'glass')],
    hands: 'black',
    kneePads: 'black',
    gear: plateCarrier('navy', 'black'),
    rifle: carbine,
  })
export const officer2020s = () =>
  person({
    coat: 'white',
    trousers: 'black',
    hat: [...beret('red'), shades(), ...headset()],
    hair: 'black',
    gear: [
      ...plateCarrier('black', 'iron'),
      cyl(-0.16, -0.17, 1.2, 0.025, 0.1, 'iron', 6),
      cyl(-0.16, -0.17, 1.3, 0.008, 0.14, 'black', 5),
    ],
  })
