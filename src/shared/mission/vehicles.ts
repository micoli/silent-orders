import type { MissionJson } from './schema'

interface Seat {
  // From the centre of the vehicle, in cells.
  right: number
  ahead: number
  // Of the seat above the ground, null inside a closed cab, where nobody is drawn.
  height: number | null
}

export interface VehicleModel {
  eras: MissionJson['era'][]
  // In cells per second.
  speed: number
  // The driver's first.
  seats: Seat[]
}

const seat = (right: number, ahead: number, height: number | null): Seat => ({ right, ahead, height })

// What patrols can be driven in; their size comes from the catalogue.
export const VEHICLES: Record<string, VehicleModel> = {
  motorcycle: { eras: ['1943', 'cold-war', '2020s'], speed: 4, seats: [seat(0, -0.22, 0.78), seat(0, -0.62, 0.8)] },
  jeep: {
    eras: ['1943', 'cold-war', '2020s'],
    speed: 3.5,
    seats: [seat(-0.35, -0.1, 0.92), seat(0.35, -0.1, 0.92), seat(-0.35, -1.05, 0.9), seat(0.35, -1.05, 0.9)],
  },
  'half-track': {
    eras: ['1943'],
    speed: 2.6,
    seats: [seat(-0.45, 0.6, null), seat(0.45, 0.6, null), seat(-0.45, -0.4, 1.05), seat(0.45, -1.2, 1.05), seat(-0.45, -2, 1.05)],
  },
  // A convoy only: nobody is seen in the cab.
  'supply-train': { eras: ['1943'], speed: 2.5, seats: [seat(0, 4.35, null)] },
  pickup: {
    eras: ['cold-war', '2020s'],
    speed: 3.5,
    seats: [seat(-0.4, 0.5, null), seat(0.4, 0.5, null), seat(-0.4, -0.7, 0.86), seat(0.4, -1.6, 0.86)],
  },
  'police-car': {
    eras: ['cold-war', '2020s'],
    speed: 4,
    seats: [seat(-0.4, 0.2, null), seat(0.4, 0.2, null), seat(-0.4, -0.7, null), seat(0.4, -0.7, null)],
  },
}
