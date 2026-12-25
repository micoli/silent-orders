import type { Part } from './mesh.ts'
import * as containers from './models/containers.ts'
import * as industry from './models/industry.ts'
import * as items from './models/items.ts'
import * as military from './models/military.ts'
import * as office from './models/office.ts'
import * as outdoors from './models/outdoors.ts'
import * as people from './models/people.ts'
import * as variants from './models/variants.ts'
import * as vehicles from './models/vehicles.ts'

const kebab = (name: string) => name.replace(/[A-Z]+/g, (upper) => `-${upper.toLowerCase()}`).replace(/([a-z])(\d)/, '$1-$2')

const named = (group: Record<string, () => Part[]>) => Object.fromEntries(Object.entries(group).map(([name, make]) => [kebab(name), make]))

export const FURNITURE = { containers, office, military, vehicles, industry, outdoors }

export const MODELS: Record<string, () => Part[]> = Object.assign(
  {},
  ...[...Object.values(FURNITURE), items, people, variants].map((group) => named(group as Record<string, () => Part[]>)),
)
