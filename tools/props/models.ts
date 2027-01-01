import * as hound from './dog.ts'
import type { Part } from './mesh.ts'
import * as city from './models/city.ts'
import * as containers from './models/containers.ts'
import * as fittings from './models/fittings.ts'
import * as guards2350 from './models/guards2350.ts'
import * as industry from './models/industry.ts'
import * as items from './models/items.ts'
import * as military from './models/military.ts'
import * as office from './models/office.ts'
import * as outdoors from './models/outdoors.ts'
import * as passers from './models/passers.ts'
import * as people from './models/people.ts'
import * as people2020s from './models/people2020s.ts'
import * as people2350 from './models/people2350.ts'
import * as peopleColdWar from './models/peopleColdWar.ts'
import * as space from './models/space.ts'
import * as tropics from './models/tropics.ts'
import * as variants from './models/variants.ts'
import * as vehicles from './models/vehicles.ts'
import * as vehicles2020s from './models/vehicles2020s.ts'
import * as vehicles2350 from './models/vehicles2350.ts'
import * as vehiclesColdWar from './models/vehiclesColdWar.ts'

const kebab = (name: string) => name.replace(/[A-Z]+/g, (upper) => `-${upper.toLowerCase()}`).replace(/([a-z])(\d)/, '$1-$2')

const named = (group: Record<string, () => Part[]>) => Object.fromEntries(Object.entries(group).map(([name, make]) => [kebab(name), make]))

// Without a suffix, a model is the one of 1943.
const ERAS = [peopleColdWar, people2020s, people2350, guards2350, vehiclesColdWar, vehicles2020s, vehicles2350]

export const FURNITURE = { containers, office, military, vehicles, industry, outdoors, city, tropics, space }

export const MODELS: Record<string, () => Part[]> = Object.assign(
  {},
  ...[...Object.values(FURNITURE), items, hound, fittings, people, passers, variants, ...ERAS].map((group) =>
    named(group as Record<string, () => Part[]>),
  ),
)
