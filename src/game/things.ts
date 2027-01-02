import * as THREE from 'three'
import { LEVEL_HEIGHT, type Mission } from '../shared/mission/compile'
import type { World } from '../shared/world/world'
import { inEra } from './eras'
import { loadModel, meshesOf } from './models'

interface Thing {
  key: string
  model: string
  x: number
  y: number
  z: number
  turn: number
}

const thingsOf = (world: World): Thing[] => [
  ...world.mission.objectives.flatMap((objective, i): Thing[] => {
    const { mission, done } = world
    if (objective.kind === 'take') {
      const { level, x, y } = objective.at
      return done[i] || !world.isShown(i)
        ? []
        : [{ key: `item-${i}`, model: objective.item, x, y, z: level * LEVEL_HEIGHT + heightAt(mission, objective.at), turn: 0 }]
    }
    if (objective.kind !== 'destroy') return []
    const { level, x, y, turn, model } = objective.target
    const target = {
      key: `target-${i}-${done[i]}`,
      model: done[i] ? (objective.opens ? 'wall-rubble' : 'rubble') : inEra(model, mission.era),
      x,
      y,
      z: level * LEVEL_HEIGHT,
      turn,
    }
    if (!objective.item || done[i] || !world.isShown(i)) return [target]
    return [target, { key: `item-${i}`, model: objective.item, x, y, z: target.z + ABOVE_TARGET, turn: 0 }]
  }),
  ...world.traps.map(({ level, x, y }) => ({ key: `trap-${level}-${x}-${y}`, model: 'trap', x, y, z: level * LEVEL_HEIGHT, turn: 0 })),
  ...world.charges.map(({ level, x, y, objective, panel }) => ({
    key: `charge-${objective}-${panel}`,
    model: 'charge',
    x,
    y,
    z: level * LEVEL_HEIGHT + 0.9,
    turn: 0,
  })),
  ...world.steaks.map(({ level, x, y }) => ({ key: `steak-${x}-${y}`, model: 'steak', x, y, z: level * LEVEL_HEIGHT, turn: 0 })),
  // A cut wire hangs from an alarm that no longer rings.
  ...world.deadAlarms.map(({ alarm }) => {
    const { level, x, y } = world.mission.alarms[alarm]!
    return { key: `dead-alarm-${alarm}`, model: 'cut-wire', x, y, z: level * LEVEL_HEIGHT + 1.2, turn: 0 }
  }),
  ...world.grenades.map(({ from, to, left }, i) => {
    const t = 1 - left
    const z = from.z + (to.level * LEVEL_HEIGHT - from.z) * t + Math.sin(Math.PI * t) * 2
    return { key: `grenade-${i}`, model: 'grenade', x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z, turn: 0 }
  }),
]

// Clears the tallest shelf.
const ABOVE_TARGET = 2.1

// An item left on a table is drawn on top of it.
const heightAt = ({ levels }: Mission, { level, x, y }: { level: number; x: number; y: number }): number => {
  const table = levels[level]!.furniture.find((piece) => TABLES[piece.model] && Math.hypot(piece.x - x, piece.y - y) < 0.7)
  return table ? TABLES[table.model]! : 0
}
const TABLES: Record<string, number> = {
  desk: 0.78,
  'computer-desk': 0.78,
  'big-table': 0.78,
  'map-table': 0.9,
  'meeting-table': 0.78,
  safe: 1,
  crate: 0.9,
  workbench: 0.9,
  cabinet: 1.2,
}

// What appears, moves or disappears during a mission, besides people.
export class Things {
  readonly group = new THREE.Group()
  private readonly shown = new Map<string, THREE.Group>()

  update(world: World, viewed: number, time: number): void {
    const things = thingsOf(world)
    for (const [key, holder] of this.shown) {
      if (things.some((thing) => thing.key === key)) continue
      this.group.remove(holder)
      this.shown.delete(key)
    }
    for (const thing of things) {
      const holder = this.shown.get(thing.key) ?? this.add(thing)
      holder.visible = thing.z < (viewed + 1) * LEVEL_HEIGHT
      holder.position.set(thing.x, thing.z, thing.y)
      if (!thing.key.startsWith('item')) continue
      holder.position.y += 0.08 + Math.sin(time * 2.5) * 0.06
      holder.rotation.y = time
    }
  }

  private add({ key, model, turn }: Thing): THREE.Group {
    const holder = new THREE.Group()
    holder.rotation.y = (-turn * Math.PI) / 2
    if (key.startsWith('item')) holder.scale.setScalar(1.4)
    this.shown.set(key, holder)
    this.group.add(holder)
    void loadModel(model).then((shared) => {
      const own = shared.clone()
      for (const mesh of meshesOf(own)) mesh.castShadow = true
      holder.add(own)
    })
    return holder
  }
}
