// Turns a definition into the mission of the game, with its furniture and scenery. The format is in definition.ts.
import { definitionSchema } from './definition.ts'
import { ROOMS } from './rooms.ts'

const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7)
const segmentsOf = (line) => {
  if (!line.ring) return [line]
  const { x, y, width, height } = line.ring
  const corners = [
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height],
  ]
  return corners.map((from, i) => ({ from, to: corners[(i + 1) % 4] }))
}
const levelOf = ({ scatter, ...level }) => ({
  ...level,
  rooms: level.rooms.map((room) => ({ ...room, floor: room.floor ?? ROOMS[room.type][2] })),
  surfaces: bridged(level.surfaces),
  walls: level.walls.flatMap(segmentsOf),
  fences: level.fences.flatMap(segmentsOf),
})
// What is laid over water after it (a pier, a bridge) opens it.
const bridged = (surfaces) =>
  surfaces.flatMap((s, i) => {
    if (s.kind !== 'water' || !('x' in s.shape)) return [s]
    let parts = [s.shape]
    for (const o of surfaces.slice(i + 1)) {
      if (o.kind === 'water' || !('x' in o.shape)) continue
      const q = o.shape
      parts = parts.flatMap((p) => {
        const x1 = Math.max(p.x, q.x),
          x2 = Math.min(p.x + p.width, q.x + q.width),
          y1 = Math.max(p.y, q.y),
          y2 = Math.min(p.y + p.height, q.y + q.height)
        if (x1 >= x2 || y1 >= y2) return [p]
        return [
          { x: p.x, y: p.y, width: p.width, height: y1 - p.y },
          { x: p.x, y: y2, width: p.width, height: p.y + p.height - y2 },
          { x: p.x, y: y1, width: x1 - p.x, height: y2 - y1 },
          { x: x2, y: y1, width: p.x + p.width - x2, height: y2 - y1 },
        ].filter((r) => r.width > 0 && r.height > 0)
      })
    }
    return parts.map((shape) => ({ kind: 'water', shape }))
  })
const QUIET = { kind: 'quiet', name: { fr: 'Aucune alarme', en: 'No alarm' }, optional: true }
const build = (m, definition, salt = 0, thin = 1) => {
  const { CATALOG } = m
  const { levels: plans, walkthrough: walk, salt: _, quiet, ...d } = structuredClone(definition)
  const random = rng(hash(d.id) + salt * 977)
  const levels = plans.map(levelOf)
  const { guards, links, team, alarms, reinforcements, extraction: ex } = d
  const objectives = quiet ? [...d.objectives, QUIET] : d.objectives
  // --- stops, starts and link ends move to the closest free place
  {
    const c = m.compile(
      m.missionSchema.parse({
        format: 1,
        name: { fr: 'x', en: 'x' },
        id: d.id,
        era: d.era,
        width: d.width,
        height: d.height,
        levels: levels.map((l) => ({ ...l, rooms: l.rooms.map(({ type, ...r }) => r) })),
        links: [],
        guards: [],
        objectives,
        team,
        extraction: ex,
      }),
    )
    const snap = (s, reach = 2.5) => {
      const lv = c.levels[s.level]
      if (!lv || m.fits(lv, s)) return
      let best = null
      for (let i = 0; i < lv.free.length; i++) {
        if (!lv.free[i]) continue
        const x = (i % c.columns) / 2,
          y = Math.floor(i / c.columns) / 2
        const q = Math.hypot(x - s.x, y - s.y)
        if (q <= reach && (!best || q < best.q)) best = { x, y, q }
      }
      if (best) {
        s.x = best.x
        s.y = best.y
      }
    }
    for (const g of guards) for (const s of g.patrol) snap(s)
    alarms.forEach((a) => snap(a))
    team.forEach((t) => snap(t.start))
    links.forEach((l) => {
      snap(l.from, 1.2)
      snap(l.to, 1.2)
    })
    if (reinforcements) snap(reinforcements.entry)
  }
  // --- decoration
  const box = (f) => {
    const c = CATALOG.get(f.model)
    if (!c) throw new Error(`${d.id}: model ${f.model}`)
    const [w, h] = f.turn % 2 ? [c.depth, c.width] : [c.width, c.depth]
    return [f.x - w / 2, f.y - h / 2, f.x + w / 2, f.y + h / 2]
  }
  const gap = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]))
  const pt = (x, y) => [x, y, x, y]
  const segBox = (b, x1, y1, x2, y2) => {
    let best = 1e9
    const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 3))
    for (let i = 0; i <= n; i++) best = Math.min(best, gap(b, pt(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n)))
    return best
  }
  const targets = objectives.filter((o) => o.kind === 'destroy').map((o) => o.target)
  levels.forEach((level, L) => {
    const spots = [
      ...team.map((t) => [t.start, 1]),
      ...alarms.map((a) => [a, 0.8]),
      ...links.flatMap((k) => [
        [k.from, 1],
        [k.to, 1],
      ]),
      ...guards.flatMap((g) => g.patrol.map((s) => [s, 0.8])),
      ...objectives.filter((o) => o.kind === 'take').map((o) => [o.at, 1.1]),
      ...walk.flatMap((w) => {
        const g = w.go ?? w.cut ?? w.at
        return g ? [[{ x: g[0], y: g[1], level: g[2] ?? 0 }, 1.1]] : []
      }),
      ...(reinforcements ? [[reinforcements.entry, 1]] : []),
    ].filter(([s]) => s.level === L)
    const legs = guards
      .flatMap((g) => (g.patrol.length < 2 ? [] : g.patrol.map((s, i) => [s, g.patrol[(i + 1) % g.patrol.length]])))
      .filter(([a, b]) => a.level === L && b.level === L)
    const stairs = links.filter((k) => k.from.level === L || k.to.level === L)
    const solids = () => [...level.furniture, ...targets.filter((t) => t.level === L)].filter((f) => CATALOG.get(f.model).solid)
    const clear = (b, inside) =>
      spots.every(([s, r]) => gap(b, pt(s.x, s.y)) >= r) &&
      level.doors.every((o) => segBox(b, ...o.from, ...o.to) >= 1.05) &&
      stairs.every((k) => segBox(b, k.from.x, k.from.y, k.to.x, k.to.y) >= 0.8) &&
      legs.every(([a, c]) => segBox(b, a.x, a.y, c.x, c.y) >= (inside ? 0.4 : 0.75)) &&
      targets.filter((t) => t.level === L).every((t) => gap(b, box(t)) >= 1.1) &&
      !(ex.level === L && gap(b, [ex.shape.x, ex.shape.y, ex.shape.x + ex.shape.width, ex.shape.y + ex.shape.height]) < 0.3)
    for (const room of level.rooms) {
      const { x, y, width: w, height: h } = room.shape
      const [wall, mid] = ROOMS[room.type]
      delete room.type
      if (wall.length)
        for (const side of [0, 1, 2, 3]) {
          const along = side % 2 ? h : w
          let at = 0.25 + random() * 0.5
          while (at < along - 0.6) {
            const model = wall[Math.floor(random() * wall.length)]
            const c = CATALOG.get(model)
            const t = [0, 1, 2, 3][side]
            if (at + c.width > along - 0.2 || random() < 0.28 / thin) {
              at += 0.8 + random()
              continue
            }
            const off = 0.14 + c.depth / 2,
              mid2 = at + c.width / 2
            const f =
              side === 0
                ? { model, x: x + mid2, y: y + off }
                : side === 2
                  ? { model, x: x + mid2, y: y + h - off }
                  : side === 1
                    ? { model, x: x + w - off, y: y + mid2 }
                    : { model, x: x + off, y: y + mid2 }
            f.x = Math.round(f.x * 20) / 20
            f.y = Math.round(f.y * 20) / 20
            f.turn = t
            const b = box(f)
            if (
              clear(b, true) &&
              solids().every((o) => {
                const g = gap(b, box(o))
                return g >= 0.85 || (g > 0.02 && Math.abs(0) < 1 && o.turn === f.turn && g >= 0.02)
              }) &&
              level.rooms.every((r) => r === room || true)
            ) {
              level.furniture.push(f)
              at += c.width + 0.12 + (random() < 0.4 ? 0.9 : 0)
            } else at += 0.5
          }
        }
      if (mid.length && Math.min(w, h) >= 5)
        for (let i = 0; i < Math.floor((w * h) / 22) * 4; i++) {
          const model = mid[Math.floor(random() * mid.length)]
          const f = {
            model,
            x: Math.round((x + 1.6 + random() * (w - 3.2)) * 2) / 2,
            y: Math.round((y + 1.6 + random() * (h - 3.2)) * 2) / 2,
            turn: Math.floor(random() * 4),
          }
          const b = box(f)
          if (
            level.furniture.filter((o) => {
              const q = box(o)
              return q[0] >= x && q[2] <= x + w && q[1] >= y && q[3] <= y + h && mid.includes(o.model) && o.mid
            }).length >= Math.floor((w * h) / 22)
          )
            break
          if (b[0] < x + 1.1 || b[1] < y + 1.1 || b[2] > x + w - 1.1 || b[3] > y + h - 1.1) continue
          if (clear(b, true) && solids().every((o) => gap(b, box(o)) >= 0.95))
            level.furniture.push(Object.defineProperty(f, 'mid', { value: true, enumerable: false }))
        }
    }
    const lines = [...level.walls, ...level.fences]
    const dry = level.surfaces
      .filter((s) => s.kind === 'water' || s.kind === 'road')
      .map((s) => {
        if (s.shape.points) {
          const xs = s.shape.points.map((p) => p[0]),
            ys = s.shape.points.map((p) => p[1])
          return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
        }
        return [s.shape.x, s.shape.y, s.shape.x + s.shape.width, s.shape.y + s.shape.height]
      })
    for (const { model, count } of plans[L].scatter) {
      let left = Math.round(count * thin)
      for (let i = 0; i < 400 && left > 0; i++) {
        const f = {
          model,
          x: Math.round((0.8 + random() * (d.width - 1.6)) * 2) / 2,
          y: Math.round((0.8 + random() * (d.height - 1.6)) * 2) / 2,
          turn: Math.floor(random() * 4),
        }
        const b = box(f)
        if (L > 0) {
          const F = [...level.floors]
          if (!F.some((q) => b[0] >= q.x + 0.2 && b[1] >= q.y + 0.2 && b[2] <= q.x + q.width - 0.2 && b[3] <= q.y + q.height - 0.2))
            continue
        }
        if (b[0] < 0.2 || b[1] < 0.2 || b[2] > d.width - 0.2 || b[3] > d.height - 0.2) continue
        if (dry.some((q) => gap(b, q) < 0.05)) continue
        if (level.rooms.some((r) => gap(b, [r.shape.x, r.shape.y, r.shape.x + r.shape.width, r.shape.y + r.shape.height]) < 1)) continue
        if (lines.some((q) => segBox(b, ...q.from, ...q.to) < 0.85)) continue
        if (!clear(b, false) || !level.furniture.every((o) => gap(b, box(o)) >= (CATALOG.get(o.model).solid ? 0.95 : 0.05))) continue
        level.furniture.push(f)
        left--
      }
    }
    for (const r of level.rooms) delete r.type
  })
  const json = { ...d, format: 1, levels, objectives }
  return { json: m.missionSchema.parse(json), walk }
}
// A change of the tuner: guards left out, by their place in the list, or another way out.
export const tweaked = (definition, { drop = [], extraction } = {}) => ({
  ...definition,
  guards: definition.guards.filter((_, i) => !drop.includes(i)),
  extraction: extraction ?? definition.extraction,
})
// Tries several decorations until the mission passes the check of the game.
export const buildMission = (m, given, tweak) => {
  let last
  const definition = tweaked(definitionSchema.parse(given), tweak)
  for (let salt = 0; salt < 8; salt++) {
    const r = build(m, definition, salt + definition.salt, salt > 4 ? 0.6 : 1)
    const problems = m.missionProblems(r.json)
    if (!problems.length) return { ...r, problems }
    last = { ...r, problems }
    if (problems.some((p) => /no wall|does not exist|outside|on level|narrower|go up/.test(p))) break
  }
  return last
}
