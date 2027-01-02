import { CATALOG, ITEMS, type ItemName } from '../shared/mission/catalog'
import type { MissionJson } from '../shared/mission/schema'
import { VEHICLES } from '../shared/mission/vehicles'

type Era = MissionJson['era']

const periods = (eras: Era[], names: string): [string, Era[]][] => names.split(' ').map((name) => [name, eras])

// Models and items not named here are found in every era before 2350.
const PERIODS = new Map<string, Era[]>([
  ...periods(['2350'], 'dome greenhouse torus-reactor rover shuttle'),
  ...periods(
    ['1943'],
    'arsenal-front shop-sign-post supply-train half-track fighter gazogene-car prison-van escort-carriage wagon-bogie steaks',
  ),
  ...periods(['1943', 'cold-war'], 'field-gun rickshaw'),
  ...periods(['cold-war'], 'sweets'),
  ...periods(
    ['cold-war', '2020s'],
    'jet helicopter helipad police-car taxi pickup scooter van traffic-cone bus-shelter turnstile excavator cement-mixer',
  ),
  ...periods(['2020s'], 'wind-blade parking-bay'),
  ...periods(['cold-war', '2020s', '2350'], 'reactor camera computer-desk hvac cash-machine vending-machine'),
  ...periods(['2020s', '2350'], 'solar-panel robot-arm drone laptop drive'),
])

// What the older eras share with 2350.
const ALSO_IN_2350 = new Set(
  (
    'antenna armchair barrels bed bench big-rock big-table board bunk bush cabinet cable-reel cafe-table chair console container conveyor ' +
    'counter crane crate crate-long crate-stack derrick desk display-case forklift fountain fuse-box gas-bottles generator hospital-bed ' +
    'kitchen lockers machine metal-shelf mine-cart pallet pipes plant planter radar rock rug safe satellite-dish servers shelf silo sofa ' +
    'map-table radio statue stove tank-fuel transformer truck turbine vat workbench ' +
    'documents briefcase tapes codebook key vial painting gold medicine mask diamonds blueprints'
  ).split(' '),
)

export const isAvailable = (name: string, era: Era): boolean => {
  const own = PERIODS.get(name)
  if (own) return own.includes(era)
  return era !== '2350' || ALSO_IN_2350.has(name)
}

export const modelsFor = (era: Era): string[] => [...CATALOG.keys()].filter((name) => isAvailable(name, era))
export const itemsFor = (era: Era): ItemName[] => ITEMS.filter((item) => isAvailable(item, era))
export const vehiclesFor = (era: Era): string[] => Object.keys(VEHICLES).filter((model) => VEHICLES[model]!.eras.includes(era))
