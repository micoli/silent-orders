// Every value to tune by playing. Distances are in cells, durations in seconds, speeds in cells per second.

export const TICK_SECONDS = 1 / 20

export const CRAWL_SPEED = 1.2
export const WALK_SPEED = 2.4
export const RUN_SPEED = 4.5
export const CARRY_SPEED = 1.6

// Heights above the level a body stands on.
export const EYES = { standing: 1.5, crawling: 0.3 }
export const CHEST = { standing: 1.2, crawling: 0.25 }

// How far the team notices guards.
export const TEAM_SIGHT = 16

export const CONE = { near: 6, far: 12, degrees: 70 }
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

export const NOISE = { run: 5, shot: 15 }

export const GUARD_FIRE = { seconds: 0.7, damage: 34, range: 7 }
export const ALARM_SECONDS = 45
// Beyond this, a guard searches by themself rather than run to an alarm.
export const ALARM_REACH = 25

export const HEALTH = 100
export const DOWN_SECONDS = 60
export const REVIVE = { seconds: 4, health: 50 }
export const STUN_SECONDS = 90
// How close hands must be: to take down, carry or revive.
export const ARM_REACH = 0.95
