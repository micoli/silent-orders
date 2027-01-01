import * as THREE from 'three'
import { heightOf } from '../shared/world/body'
import { isAboard, type Vehicle } from '../shared/world/vehicle'
import type { World } from '../shared/world/world'
import { inEra } from './eras'
import { Machine } from './machine'

const REMEMBERED = 0.55

interface Shown {
  machine: Machine
  // Where the team last saw it.
  at: Vehicle | null
}

// The vehicles of the patrols. The team knows of them what it knows of their crew.
export class Vehicles {
  readonly group = new THREE.Group()
  private readonly shown = new Map<number, Shown>()

  update({ guards, sightings, mission }: World, vehicles: Vehicle[]): void {
    for (const vehicle of vehicles) {
      const known = this.shown.get(vehicle.id) ?? this.add(vehicle, inEra(vehicle.model, mission.era))
      const crew = guards.filter((guard) => guard.ride?.vehicle === vehicle.id && isAboard(guard))
      const isSeen = crew.some(({ id }) => sightings.get(id)?.visible)
      // A convoy is too big not to be noticed.
      const isParked = !vehicle.away && (vehicle.convoy || (!crew.length && known.at !== null))
      if (isSeen || isParked) known.at = vehicle
      else if (!crew.some(({ id }) => sightings.has(id))) known.at = null
      known.machine.group.visible = known.at !== null
      if (!known.at) continue
      known.machine.fade(isSeen || isParked ? 1 : REMEMBERED, !isSeen && !isParked)
      known.machine.place(known.at, heightOf(known.at.level))
    }
  }

  private add({ id }: Vehicle, model: string): Shown {
    const shown = { machine: new Machine(model), at: null }
    this.shown.set(id, shown)
    this.group.add(shown.machine.group)
    return shown
  }

  dispose(): void {
    for (const { machine } of this.shown.values()) machine.dispose()
  }
}
