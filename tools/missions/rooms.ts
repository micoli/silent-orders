import type { SurfaceKind } from '../../src/shared/mission/schema.ts'

type Models = string[]

// How each type of room is furnished: along the walls, in the middle, and its usual floor.
export const ROOMS = {
  office: [['shelf', 'cabinet', 'plant', 'board', 'safe', 'lockers'], ['desk'], 'wood'],
  modern: [['computer-desk', 'cabinet', 'plant', 'board', 'shelf'], ['computer-desk'], 'carpet'],
  archive: [['shelf', 'metal-shelf', 'cabinet', 'shelf', 'lockers'], ['metal-shelf', 'shelf'], 'wood'],
  barracks: [['bunk', 'lockers', 'bunk', 'stove'], ['big-table'], 'wood'],
  store: [['crate-stack', 'metal-shelf', 'sacks', 'barrels', 'pallet', 'crate'], ['crate-stack', 'crate-long'], 'concrete'],
  workshop: [['workbench', 'machine', 'metal-shelf', 'gas-bottles', 'fuse-box'], ['machine', 'workbench'], 'concrete'],
  home: [['bed', 'kitchen', 'cabinet', 'shelf', 'plant', 'armchair', 'sofa'], ['big-table'], 'wood'],
  bar: [['counter', 'shelf', 'barrels', 'plant', 'sofa'], ['big-table', 'big-table'], 'wood'],
  lab: [['console', 'workbench', 'cabinet', 'servers', 'gas-bottles'], ['workbench'], 'tile'],
  tech: [['servers', 'console', 'fuse-box', 'servers', 'cabinet'], ['servers'], 'metal'],
  ward: [['hospital-bed', 'cabinet', 'plant', 'lockers'], ['hospital-bed'], 'tile'],
  shop: [['display-case', 'shelf', 'counter', 'plant'], ['display-case'], 'tile'],
  temple: [['jars', 'column', 'stone-lantern', 'jars'], ['column'], 'tile'],
  hall: [['plant', 'sofa', 'bench', 'board', 'armchair'], ['planter'], 'tile'],
  salon: [['sofa', 'armchair', 'plant', 'cabinet', 'shelf'], ['armchair'], 'carpet'],
  casino: [['armchair', 'plant', 'sofa', 'counter'], ['roulette-table', 'roulette-table'], 'carpet'],
  factory: [['fuse-box', 'pipes', 'workbench', 'gas-bottles', 'cable-reel', 'metal-shelf'], ['machine', 'pallet'], 'concrete'],
  radio: [['radio', 'cabinet', 'fuse-box', 'board'], ['map-table'], 'wood'],
  museum: [['display-case', 'plant', 'bench', 'display-case'], ['display-case', 'statue'], 'wood'],
  kitchen: [['kitchen', 'metal-shelf', 'cabinet', 'barrels'], ['workbench'], 'tile'],
  empty: [[], [], 'concrete'],
} satisfies Record<string, [walls: Models, middle: Models, floor: SurfaceKind]>
