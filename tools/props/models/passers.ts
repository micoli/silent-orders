import { cap, headscarf, neckline, openCollar, ushanka } from '../gear.ts'
import { buttons, chestPockets } from '../harness.ts'
import { box, type Color, cyl, oval } from '../kit.ts'
import { person } from '../person.ts'
import { womanChest } from '../trunk.ts'

// People of the street: no weapon, and warmer colours than any uniform.
const coat = (color: Color, trousers: Color, hat: Color) => () =>
  person({
    coat: color,
    trousers,
    hair: 'wood_dark',
    hat: [cyl(0, 0, 1.59, 0.17, 0.025, hat, 12), oval(0, 0, 1.61, 0.125, 0.135, 0.1, hat, 0.6)],
    long: true,
    gear: [neckline('cream'), ...openCollar(color), ...buttons('black')],
  })

const dress = (color: Color, scarf: Color) => () =>
  person({
    coat: color,
    trousers: 'wood_dark',
    hair: 'copper',
    woman: true,
    long: true,
    hat: [headscarf(scarf)],
    gear: [neckline('skin_shade'), ...openCollar(scarf), ...buttons(scarf, womanChest), box(-0.27, 0, 0.6, 0.09, 0.22, 0.2, 'sand')],
  })

const worker = (color: Color, hat: () => ReturnType<typeof cap>) => () =>
  person({
    coat: color,
    trousers: 'navy',
    hair: 'iron',
    hat: hat(),
    moustache: true,
    gear: [neckline('white'), ...openCollar(color), ...chestPockets(color)],
  })

export const passerCoat = coat('wood', 'wood_dark', 'wood_dark')
export const passerDress = dress('cream', 'red')
export const passerWorker = worker('copper', () => cap('wood_dark'))

export const passerCoatColdWar = coat('wood_dark', 'black', 'black')
export const passerDressColdWar = dress('red', 'cream')
export const passerWorkerColdWar = worker('sand', () => ushanka('wood', 'wood_dark'))

export const passerCoat2020s = coat('orange', 'navy', 'navy')
export const passerDress2020s = dress('yellow', 'blue')
export const passerWorker2020s = worker('white', () => cap('red', 'red'))

export const passerCoat2350 = coat('copper', 'iron', 'cream')
export const passerDress2350 = dress('gold', 'white')
export const passerWorker2350 = worker('cream', () => cap('orange', 'orange'))
