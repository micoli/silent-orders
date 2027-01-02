import type { Mission } from '../shared/mission/compile'
import type { AnimalName } from './catalog'

const TREES = ['tree', 'pine', 'snowy-pine', 'baobab', 'acacia', 'jungle-tree']

export interface Ambience {
  // Heard now and then, from around the map.
  calls: AnimalName[]
  wind: boolean
}

type Setting = Pick<Mission, 'era' | 'ground' | 'light' | 'levels'>

export const ambienceOf = ({ era, ground, light, levels }: Setting): Ambience => {
  // No such life in orbit, nor any wind.
  if (era === '2350') return { calls: [], wind: false }
  const stands = (models: string[]) => levels.some(({ furniture }) => furniture.some(({ model }) => models.includes(model)))
  const wooded = stands(TREES)
  const farmland = ground === 'grass' && era === '1943' && light !== 'night' && !stands(['jungle-tree'])
  const calls: [AnimalName, boolean][] = [
    ['bird', wooded && light === 'day'],
    ['owl', wooded && light !== 'day'],
    ['cow', farmland],
    ['sheep', farmland],
    ['car', ground === 'concrete' || era === '2020s'],
  ]
  return { calls: calls.flatMap(([name, present]) => (present ? [name] : [])), wind: ground === 'snow' || ground === 'sand' }
}

export const TITLE_AMBIENCE: Ambience = { calls: ['owl'], wind: true }

// Seconds between two calls of the same kind.
export const REST: Record<AnimalName, [least: number, most: number]> = {
  bird: [2, 8],
  owl: [12, 30],
  cow: [18, 45],
  sheep: [14, 40],
  car: [20, 50],
}
