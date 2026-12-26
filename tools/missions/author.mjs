// Turns a definition, a mission in shorthand, into the JSON of the game with its furniture and scenery. The shorthand is in README.md.
const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7)
const split = (s, d = ';') =>
  (s ?? '')
    .split(d)
    .map((x) => x.trim())
    .filter(Boolean)
const nums = (s) =>
  s
    .trim()
    .split(/[\s,]+/)
    .map(Number)
const rect = (a) => ({ x: a[0], y: a[1], width: a[2], height: a[3] })
const place = (s) => {
  const [p, l] = s.split('@')
  const [x, y] = nums(p)
  return { level: Number(l ?? 0), x, y }
}
const WHO = { inf: 'infiltrator', spy: 'spy', sap: 'sapper' }
const KINDS = { p: 'patroller', s: 'sentry', o: 'officer' }
// type: [walls, middle, floor]
const ROOMS = {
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
}
const levelOf = (d) => {
  const rooms = split(d.rooms).map((r) => {
    const [head, geo] = r.split('|')
    const [type, ...name] = head.trim().split(' ')
    const [g, floor] = geo.split('>')
    return { type, name: name.join(' ') || type, shape: rect(nums(g)), floor: floor?.trim() || ROOMS[type][2] }
  })
  const seg = (s) => {
    const a = nums(s)
    return { from: [a[0], a[1]], to: [a[2], a[3]] }
  }
  const line = (s) =>
    split(s).flatMap((x) => {
      if (x.startsWith('ring')) {
        const [X, Y, W, H] = nums(x.slice(4))
        return [
          [X, Y, X + W, Y],
          [X + W, Y, X + W, Y + H],
          [X + W, Y + H, X, Y + H],
          [X, Y + H, X, Y],
        ].map((a) => seg(a.join(' ')))
      }
      return [seg(x)]
    })
  return {
    floors: split(d.floors).map((f) => rect(nums(f))),
    rooms,
    surfaces: bridged(
      split(d.surf).map((s) => {
        const [k, ...r] = s.split(' ')
        const a = nums(r.join(' '))
        return {
          kind: k,
          shape: a.length === 4 ? rect(a) : { points: Array.from({ length: a.length / 2 }, (_, i) => [a[2 * i], a[2 * i + 1]]) },
        }
      }),
    ),
    walls: line(d.walls),
    fences: line(d.fences),
    doors: split(d.doors).map(seg),
    furniture: split(d.f).flatMap((s) => {
      const [model, ...r] = s.split(' ')
      return r
        .join(' ')
        .split('/')
        .map((q) => {
          const [x, y, t = 0] = nums(q)
          return { model, x, y, turn: t }
        })
    }),
  }
}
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
const parseText = (s) => {
  const [fr, en] = s.split('|').map((x) => x.trim())
  return { fr, en }
}
const parseWalk = (w) =>
  split(w).map((s) => {
    const [who, verb, ...r] = s.split(' ')
    const a = r.join(' ')
    const step = { who: WHO[who] }
    if (!step.who) throw new Error('who? ' + s)
    if (verb === 'go' || verb === 'cut') {
      const p = place(a)
      step[verb] = p.level ? [p.x, p.y, p.level] : [p.x, p.y]
    } else if (verb === 'hide') {
      const [id, at] = a.split(' ')
      const p = place(at)
      step.hide = Number(id)
      step.at = p.level ? [p.x, p.y, p.level] : [p.x, p.y]
    } else step[verb] = Number(a)
    return step
  })
const build = (m, d, salt = 0, thin = 1) => {
  const { CATALOG } = m
  const random = rng(hash(d.id) + salt * 977)
  const levels = [levelOf(d), ...(d.up ?? []).map(levelOf)]
  const guards = split(d.guards).map((s) => {
    const [k, ...r] = s.split(/\s+/)
    let followers = 0
    const patrol = []
    for (const each of r) {
      if (each[0] === '+') {
        followers = Number(each.slice(1))
        continue
      }
      const [p, l] = each.split('@')
      const [x, y, wait, facing] = p.split(',').map((v) => (v === '' ? undefined : Number(v)))
      patrol.push({ level: Number(l ?? 0), x, y, wait: wait ?? (k === 's' ? 0 : 2), ...(facing === undefined ? {} : { facing }) })
    }
    return { kind: KINDS[k], patrol, followers }
  })
  const objectives = split(d.obj).map((s) => {
    const optional = s[0] === '?'
    const [head, ...t] = s.replace(/^\?/, '').split('|')
    const [kind, ...r] = head.trim().split(' ')
    const name = parseText(t.join('|'))
    if (kind === 'take') {
      return { kind, name, optional, item: r[0], at: place(r.slice(1).join(' ')) }
    }
    if (kind === 'destroy') {
      const [q, l] = r.slice(1).join(' ').split('@')
      const [x, y, turn = 0] = nums(q)
      return { kind, name, optional, target: { level: Number(l ?? 0), x, y, model: r[0], turn } }
    }
    const [q, l] = r.join(' ').split('@')
    return { kind: 'reach', name, optional, level: Number(l ?? 0), shape: rect(nums(q)) }
  })
  if (d.quiet !== false) objectives.push({ kind: 'quiet', name: { fr: 'Aucune alarme', en: 'No alarm' }, optional: true })
  const links = split(d.links).map((s) => {
    const [kind, ...r] = s.split(' ')
    const [l, x, y, X, Y] = nums(r.join(' '))
    return { kind, from: { level: l, x, y }, to: { level: l + 1, x: X, y: Y } }
  })
  const team = split(d.team).map((s) => {
    const [k, ...r] = s.split(' ')
    const extra = {}
    const rest = r.filter((x) => {
      const q = /^(bullets|medkits|traps|grenades)=(\d+)$/.exec(x)
      if (q) extra[q[1]] = Number(q[2])
      return !q
    })
    return { specialist: WHO[k], start: place(rest.join(' ')), ...(Object.keys(extra).length ? { supplies: extra } : {}) }
  })
  const alarms = split(d.alarms).map(place)
  const walk = parseWalk(d.walk)
  const ex = (() => {
    const [q, l] = d.ex.split('@')
    return { level: Number(l ?? 0), shape: rect(nums(q)) }
  })()
  let reinforcements
  if (d.reinf) {
    const [p, c] = d.reinf.split('x')
    reinforcements = { entry: place(p), count: Number(c) }
  }
  // --- stops, starts and link ends move to the closest free place
  {
    const c = m.compile(
      m.missionSchema.parse({
        format: 1,
        name: { fr: 'x', en: 'x' },
        id: d.id,
        era: d.era,
        width: d.w,
        height: d.h,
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
    const wild = L === 0 ? d.wild : d.up[L - 1].wild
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
    for (const w of (wild ?? '').split(/\s+/).filter(Boolean)) {
      const [model, n] = w.split('*')
      let left = Math.round(Number(n ?? 1) * thin)
      for (let i = 0; i < 400 && left > 0; i++) {
        const f = {
          model,
          x: Math.round((0.8 + random() * (d.w - 1.6)) * 2) / 2,
          y: Math.round((0.8 + random() * (d.h - 1.6)) * 2) / 2,
          turn: Math.floor(random() * 4),
        }
        const b = box(f)
        if (L > 0) {
          const F = [...level.floors]
          if (!F.some((q) => b[0] >= q.x + 0.2 && b[1] >= q.y + 0.2 && b[2] <= q.x + q.width - 0.2 && b[3] <= q.y + q.height - 0.2))
            continue
        }
        if (b[0] < 0.2 || b[1] < 0.2 || b[2] > d.w - 0.2 || b[3] > d.h - 0.2) continue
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
  const json = {
    format: 1,
    name: { fr: d.fr, en: d.en },
    width: d.w,
    height: d.h,
    briefing: { fr: d.brief[0], en: d.brief[1] },
    levels,
    links,
    guards,
    alarms,
    objectives,
    restricted: split(d.restr).map((s) => {
      const [q, l] = s.split('@')
      return { level: Number(l ?? 0), shape: rect(nums(q)) }
    }),
    team,
    id: d.id,
    era: d.era,
    ground: d.g,
    light: d.l,
    rank: d.rank ?? 0,
    par: d.par ?? 600,
    ...(reinforcements ? { reinforcements } : {}),
    extraction: ex,
  }
  return { json: m.missionSchema.parse(json), walk }
}
export const parts = (text) => split(text)
// A change of the tuner: guards left out, by their place in the list, or another way out.
export const tweaked = (definition, { drop = [], ex } = {}) => ({
  ...definition,
  guards: split(definition.guards)
    .filter((_, i) => !drop.includes(i))
    .join('; '),
  ex: ex ?? definition.ex,
})
// Tries several decorations until the mission passes the check of the game.
export const buildMission = (m, given, tweak) => {
  let last
  const d = tweaked(given, tweak)
  for (let salt = 0; salt < 8; salt++) {
    const r = build(m, d, salt + (d.salt ?? 0), salt > 4 ? 0.6 : 1)
    const problems = m.missionProblems(r.json)
    if (!problems.length) return { ...r, problems }
    last = { ...r, problems }
    if (problems.some((p) => /no wall|does not exist|outside|on level|narrower|go up/.test(p))) break
  }
  return last
}
