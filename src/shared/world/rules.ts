// Every value to tune by playing. Distances are in cells, durations in seconds, speeds in cells per second.

export const TICK_SECONDS = 1 / 20

export const CRAWL_SPEED = 1.2
export const WALK_SPEED = 2.4
export const RUN_SPEED = 4.5
export const CARRY_SPEED = 1.6
export const SWIM_SPEED = { surface: 1.6, under: 1.2 }
// How long the diver stays under water, how fast their breath comes back, and the least they need to dive.
export const AIR = { seconds: 15, back: 3, least: 3 }

// Heights above the level a body stands on.
export const EYES = { standing: 1.5, crawling: 0.3 }
export const CHEST = { standing: 1.2, crawling: 0.25 }

// How far the team discovers guards. Those it knows of stay in sight at any distance, as long as nothing hides them.
export const TEAM_SIGHT = 16
// How long the team still follows a guard that something hides, so that they do not blink behind every wall.
export const FOLLOW_SECONDS = 20
// How long it then remembers where it lost them.
export const MEMORY_SECONDS = 4

export const CONE = { near: 6, far: 12, degrees: 70 }
// A driver looks at the road; machines see less far than people, and a drone sees widely.
export const DRIVER_CONE = { near: 6, far: 13, degrees: 45 }
// A dog sees someone lying down as far as a guard sees someone standing, and three cells further when upright.
export const DOG_CONE = { near: 12, far: 15, degrees: 180 }
// Beyond `quick`, a dog takes `farSeconds` to make someone out.
export const DOG = { quick: 6, farSeconds: 4, bark: 10, barkSeconds: 4, speed: 3 }
// Thrown up to `reach`, smelled up to `smell`.
export const STEAK = { reach: 8, smell: 12, eatSeconds: 3, taken: 2 }
export const CAMERA_CONE = { near: 5, far: 10, degrees: 50 }
export const DRONE_CONE = { near: 5, far: 9, degrees: 100 }
// All around a guard, someone walking is noticed as if in front of them.
export const CLOSE = 1
export const DETECTION_SECONDS = { near: 0.5, far: 2 }
export const FORGET_SECONDS = 2.5
// The share of detection from which a guard stops to look.
export const SUSPICION_AT = 0.35
export const LOOK_SECONDS = 3
export const SEARCH_SECONDS = 30
export const SEARCH_RADIUS = 5
// How long a guard goes on towards someone they lost sight of.
export const LOST_SECONDS = 1.5
export const GUARD_SPEED = { calm: 1.5, suspicion: 1.9, alert: 3.2, search: 2.1 }

// Steps are only heard with nothing in between.
// How fast a vehicle turns, in radians per second, and how close it gets to someone in its way.
export const VEHICLE = { turn: 1.8, gap: 1.2 }
// How long a camera takes to sweep there and back. One that does not sweep still follows a little who it sees.
export const CAMERA = { sweepSeconds: 12, least: 20 }
// How far a drone stays from whom it follows.
export const DRONE = { speed: { calm: 2, alert: 3 }, keeps: 3 }
// How often a machine calls the guards, and how far from what it saw.
export const CALL = { seconds: 6, reach: 20 }
export const MACHINE_HEALTH = 50

export const NOISE = { walk: 2, run: 5, shot: 15, rifle: 10, blast: 20, cry: 10, railgun: 15, pulse: 5 }

export const GUARD_FIRE = { seconds: 0.7, damage: 34, range: 7 }
export const ALARM_SECONDS = 45
// Beyond this, a guard searches by themself rather than run to an alarm.
export const ALARM_REACH = 25

export const HEALTH = 100
export const DOWN_SECONDS = 60
export const REVIVED_HEALTH = 50
export const STUN_SECONDS = 90
// How often a tied guard who is awake cries out.
export const CRY_SECONDS = 8
// How long another guard takes to free them, and from how close.
export const UNTIE = { seconds: 3, reach: 1.2 }
// How close hands must be: to take down, carry or revive.
export const ARM_REACH = 0.95
// How close someone crawling gets before standing up to act; from further when the guard walks away, faster than they crawl.
export const LUNGE = { still: 1.6, walking: 3.5 }
// An item can lie on the far side of a table, but not behind a wall.
export const TAKE_REACH = 1.4

export const AIRLOCK_SECONDS = 3
// The air each specialist has for the vacuum, how much faster running uses it, the share the diver uses, and the health lost each second without.
// Also how far the radio of a guard in a suit reaches, and how long one without survives a breach.
export const VACUUM = { supply: 60, running: 3, diver: 0.5, harm: 5, radio: 20, venting: 5 }
// The share of the air supply at which players are warned.
export const LOW_AIR = 0.25
export const REFILL_SECONDS = 5

export const PISTOL = { damage: 50, drawnSeconds: 3 }
// The marksman discovers guards from further than the others.
export const RIFLE = { damage: 100, drawnSeconds: 3, reach: 24, sight: 28 }
export const DROWN_REACH = 1.5
export const HEAL = 50
export const SUPPLIES = { bullets: 8, medkits: 1, traps: 2, grenades: 2, cartridges: 4, steaks: 3 }
// What an era changes in them.
export const suppliesOf = (era: string): typeof SUPPLIES => (era === '2350' ? { ...SUPPLIES, cartridges: 2 } : SUPPLIES)
// What a body gives to whoever loots it, by kind of supply.
export const LOOT = { bullets: 4, medkits: 1, grenades: 1, cartridges: 1 }
// How long the players are told what was found.
export const FOUND_SECONDS = 2.5
export const TRAP_REACH = 0.5
export const GRENADE = { flight: 1, radius: 2.5, damage: 100 }
export const CHARGE = { fuse: 20, radius: 3, damage: 100 }
export const STONE = { heard: 6, seconds: 4 }
// How far the pulse is thrown, how far around it machines are blinded, and for how long.
export const PULSE = { reach: 8, radius: 4, seconds: 20 }
// How long a hologram stands, and how long a guard drawn by one then ignores others.
export const HOLOGRAM = { reach: 10, seconds: 8, weary: 30 }
export const HACK = { reach: 6 }
// How long a guard listens to the spy.
export const TALK_SECONDS = 20
// How long a guard then ignores more talk, or more stones.
export const WEARY_SECONDS = { talk: 30, stone: 8 }
export const OFFICER_EXPOSES = { reach: 4, seconds: 2 }
// The passers-by needed around someone to blend in, how far they may be, and the pace they walk at.
export const CROWD = { around: 3, reach: 3, speed: 1.5 }

export const WARD = {
  health: HEALTH,
  // Behind whoever a ward follows.
  gap: 1,
  // Further than this, a ward hurries to catch up.
  lagging: 3,
  hurry: 1.25,
  repath: 0.4,
  // To take a group in charge, or to untie it on the way.
  take: 1,
  untie: 3,
}
