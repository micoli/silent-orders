export const GROUPS = ['containers', 'office', 'military', 'vehicles', 'industry', 'outdoors'] as const

export interface Model {
  group: (typeof GROUPS)[number]
  // The footprint, before any turn, in cells.
  width: number
  depth: number
  // How high it hides, 0 when it can be seen through.
  cover: number
  // Whether people have to walk around it.
  solid: boolean
}

type Row = [width: number, depth: number, cover: number, solid?: false]

const ROWS: Record<Model['group'], Record<string, Row>> = {
  containers: {
    crate: [1, 1, 0.85],
    'crate-long': [2, 1, 0.85],
    'crate-stack': [2, 1, 1.65],
    'ammo-crate': [1, 0.5, 0.4],
    barrel: [0.6, 0.6, 0.88],
    barrels: [1.2, 0.6, 0.88],
    'fuel-drums': [1.9, 1.2, 0.88],
    sacks: [1.8, 0.6, 0.5],
    container: [6, 2.4, 2.45],
    pallet: [1, 1, 0.68],
    'gas-bottles': [0.8, 0.3, 1.2],
    dustbin: [1.2, 0.8, 1.15],
  },
  office: {
    desk: [1.7, 0.8, 0.8],
    'computer-desk': [1.7, 0.8, 1.2],
    'big-table': [1.9, 0.9, 0.76],
    'map-table': [1.9, 1.3, 0.85],
    'meeting-table': [2.7, 1.9, 0.76],
    shelf: [1.9, 0.4, 1.95],
    'metal-shelf': [1.9, 0.5, 1.9],
    cabinet: [0.9, 0.5, 1.35],
    lockers: [1.5, 0.5, 1.85],
    safe: [0.9, 0.8, 1.05],
    board: [1.8, 0.3, 1.85],
    chair: [0.4, 0.4, 0],
    armchair: [0.8, 0.8, 0.9],
    sofa: [1.9, 0.8, 0.9],
    bed: [1.9, 0.9, 0.5],
    bunk: [1.9, 0.9, 1.4],
    stove: [0.8, 0.8, 0.85],
    kitchen: [3, 0.7, 0.9],
    rug: [3, 2, 0, false],
    plant: [0.5, 0.5, 0.9],
  },
  military: {
    sandbags: [1.9, 0.4, 0.95],
    barrier: [2, 0.4, 0],
    'concrete-block': [2, 0.6, 0.9],
    hedgehog: [1.3, 1.3, 0],
    radio: [1.4, 0.7, 1.2],
    'tape-recorder': [1.4, 0.7, 1.7],
    antenna: [1.3, 1.3, 0],
    radar: [1.7, 1.7, 0.7],
    'field-gun': [1.4, 3.2, 1.2],
    missile: [1.7, 4.8, 1.4],
    tent: [4, 3, 2.1],
    generator: [1.7, 0.9, 0.97],
    flag: [0.4, 0.4, 0],
    searchlight: [0.8, 0.8, 0],
    mortar: [0.7, 0.7, 0],
  },
  vehicles: {
    car: [1.8, 3.9, 1.3],
    'black-car': [1.8, 3.9, 1.3],
    jeep: [1.7, 3.2, 0.9],
    truck: [2, 5.7, 2.4],
    van: [2, 4.7, 2.1],
    armoured: [2.2, 4.8, 1.7],
    tank: [2.8, 5.2, 1.9],
    forklift: [1.1, 2.5, 0.95],
    wagon: [6.9, 2.2, 2.9],
    locomotive: [7, 2.3, 2.9],
    boat: [1.8, 4.4, 0.7],
    helicopter: [1.6, 4.4, 1.85],
    drone: [1.2, 3.2, 0.9],
  },
  industry: {
    servers: [2.5, 0.9, 2],
    'fuse-box': [0.9, 0.5, 1.7],
    console: [2.7, 0.9, 1.4],
    machine: [1.9, 1.1, 1.4],
    boiler: [2.6, 1.5, 1.7],
    'tank-fuel': [2.8, 2.8, 2.6],
    pipes: [3, 0.8, 0.75],
    workbench: [1.9, 0.8, 0.9],
    turbine: [2.8, 1.7, 1.75],
    reactor: [2.7, 2.7, 2.4],
    crane: [1.7, 1.7, 0.4],
    camera: [0.3, 0.3, 0],
    'solar-panel': [1.9, 1.1, 0.9],
    'satellite-dish': [1.2, 1.2, 1.2],
  },
  outdoors: {
    tree: [0.4, 0.4, 2],
    pine: [0.8, 0.8, 2.6],
    'snowy-pine': [0.8, 0.8, 2.6],
    'dead-tree': [0.4, 0.4, 0],
    palm: [0.4, 0.4, 0],
    bush: [1.1, 0.8, 0.6],
    hedge: [2, 0.6, 1.15],
    rock: [1.1, 1, 0.8],
    'big-rock': [2.5, 2, 1.8],
    logs: [1.9, 1.5, 0.9],
    hay: [1.1, 1.2, 1.2],
    lamppost: [0.3, 0.3, 0],
    well: [1.3, 1.3, 0.85],
    bench: [1.7, 0.5, 0.45],
    fountain: [2.6, 2.6, 0.5],
    statue: [1.1, 1.1, 1.8],
    market: [1.8, 1, 0.9],
    signpost: [0.2, 0.2, 0],
    hut: [2, 2, 2.6],
    cottage: [3.9, 2.9, 3],
    graves: [1.8, 0.4, 0.8],
    snowdrift: [1.9, 1.3, 0.5],
    tyres: [1.5, 0.8, 0.7],
    rails: [4, 2.2, 0, false],
  },
}

export const CATALOG = new Map<string, Model>(
  GROUPS.flatMap((group) =>
    Object.entries(ROWS[group]).map(([name, [width, depth, cover, solid = true]]): [string, Model] => [
      name,
      { group, width, depth, cover, solid },
    ]),
  ),
)

// What a mission can ask to take: objects lying around, not furniture.
export const ITEMS = ['documents', 'briefcase', 'tapes', 'laptop', 'codebook', 'vial', 'painting', 'key'] as const
export type ItemName = (typeof ITEMS)[number]
