const ROOM_CODE = /([?&]room=)[^&#\s"']+/g

// Whoever reads the code of a room can join its game. Changes the value in place.
export const withoutRoomCode = <T>(value: T, seen = new WeakSet<object>()): T => {
  if (typeof value === 'string') return value.replace(ROOM_CODE, '$1hidden') as T
  if (typeof value !== 'object' || value === null || seen.has(value)) return value
  seen.add(value)
  const record = value as Record<string, unknown>
  for (const key of Object.keys(record)) record[key] = withoutRoomCode(record[key], seen)
  return value
}
