export interface Voice {
  id: number
  distance: number
}

export const MOST_AT_ONCE = 16

// Who makes room for a sound that starts: nobody (undefined), the furthest one, or the new one itself (null).
export const roomFor = <T extends Voice>(playing: T[], distance: number, most = MOST_AT_ONCE): T | null | undefined => {
  if (playing.length < most) return undefined
  const furthest = playing.reduce((far, each) => (each.distance > far.distance ? each : far))
  return furthest.distance > distance ? furthest : null
}
