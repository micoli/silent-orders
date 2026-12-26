import type { LevelJson, MissionJson, ObjectiveJson, ShapeJson } from '../../src/shared/mission/schema.ts'

// A plan is reduced to this many cells, so that maps of different sizes compare.
const COLUMNS = 24
const ROWS = 18

type Plan = Uint8Array
type Kind = 1 | 2 | 3

const [ROOM, WATER, ROAD]: [Kind, Kind, Kind] = [1, 2, 3]

const boxOf = (shape: ShapeJson) => {
  if (!('points' in shape)) return shape
  const [xs, ys] = [shape.points.map(([x]) => x), shape.points.map(([, y]) => y)]
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y }
}

const planOf = ({ levels, width, height }: MissionJson): Plan => {
  const plan = new Uint8Array(COLUMNS * ROWS)
  const paint = (shape: ShapeJson, kind: Kind) => {
    const box = boxOf(shape)
    for (let row = 0; row < ROWS; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const [x, y] = [((column + 0.5) / COLUMNS) * width, ((row + 0.5) / ROWS) * height]
        if (x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height) plan[row * COLUMNS + column] = kind
      }
    }
  }
  const { surfaces, rooms }: LevelJson = levels[0]!
  for (const { kind, shape } of surfaces) if (kind === 'water' || kind === 'road') paint(shape, kind === 'water' ? WATER : ROAD)
  for (const { shape } of rooms) paint(shape, ROOM)
  return plan
}

const flipped = (plan: Plan, across: boolean, down: boolean): Plan =>
  plan.map((_, i) => {
    const [column, row] = [i % COLUMNS, Math.floor(i / COLUMNS)]
    return plan[(down ? ROWS - 1 - row : row) * COLUMNS + (across ? COLUMNS - 1 - column : column)]!
  })

const overlap = (a: Plan, b: Plan): number => {
  let [same, either] = [0, 0]
  a.forEach((kind, i) => {
    if (!kind && !b[i]) return
    either++
    if (kind === b[i]) same++
  })
  return either ? same / either : 0
}

// How alike two ground plans are, from 0 to 1, whichever way they are turned over.
export const planLikeness = (a: MissionJson, b: MissionJson): number => {
  const [mine, other] = [planOf(a), planOf(b)]
  return Math.max(...[false, true].flatMap((across) => [false, true].map((down) => overlap(mine, flipped(other, across, down)))))
}

const goalOf = (objective: ObjectiveJson): string => {
  if (objective.kind === 'take') return `take ${objective.item}`
  return objective.kind === 'destroy' ? `destroy ${objective.target.model}` : objective.kind
}

// What a mission asks for, in a word for each objective.
export const goalsOf = ({ objectives }: MissionJson): string[] => objectives.filter(({ kind }) => kind !== 'quiet').map(goalOf).sort() // biome-ignore format: a chain

// One pair of missions in a hundred is that alike.
const TOO_ALIKE = 0.7
const MOST_NAMED = 3
const MANY_ALIKE = 3

// What a mission repeats of the others.
export const repetitionsOf = (mission: MissionJson, others: MissionJson[]): string[] => {
  const rest = others.filter(({ id }) => id !== mission.id)
  const plans = rest
    .map((other) => ({ id: other.id, likeness: planLikeness(mission, other) }))
    .filter(({ likeness }) => likeness >= TOO_ALIKE)
    .sort((a, b) => b.likeness - a.likeness)
  const closest = plans.slice(0, MOST_NAMED).map(({ id, likeness }) => `${id} (${Math.round(likeness * 100)}%)`)
  const goals = goalsOf(mission).join(', ')
  const same = rest.filter((other) => other.era === mission.era && goalsOf(other).join(', ') === goals).map(({ id }) => id)
  const names = rest.filter(({ name }) => name.en === mission.name.en || name.fr === mission.name.fr).map(({ id }) => id)
  return [
    ...(plans.length ? [`its buildings, roads and water are laid out like in ${plans.length} others: ${closest.join(', ')}`] : []),
    ...(same.length >= MANY_ALIKE ? [`${same.length} missions of its era ask for the same (${goals}): ${same.join(', ')}`] : []),
    ...names.map((id) => `it has the name of ${id}`),
  ]
}
