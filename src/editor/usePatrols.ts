import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import type { Mission } from '../shared/mission/compile'
import { patrolFrames, watchedShare } from '../shared/world/patrols'

export const PATROL_SECONDS = 90
const EVERY = 0.25
const HEAT_EVERY = 3

// The calm patrols of a mission: where the guards are at a chosen time, and how much each place is watched.
export const usePatrols = (mission: Mission | null, level: number) => {
  const settled = useDeferredValue(mission)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [heatShown, setHeatShown] = useState(false)
  const active = playing || heatShown || time > 0
  const frames = useMemo(() => (settled && active ? patrolFrames(settled, PATROL_SECONDS, EVERY) : []), [settled, active])
  const heat = useMemo(() => {
    if (!settled || !heatShown || level >= settled.levels.length) return null
    return watchedShare(settled, frames.filter((_, i) => i % HEAT_EVERY === 0), level) // biome-ignore format: a call
  }, [settled, frames, heatShown, level])

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setTime((current) => (current >= PATROL_SECONDS ? 0 : current + EVERY)), EVERY * 1000)
    return () => clearInterval(timer)
  }, [playing])

  return { time, setTime, playing, setPlaying, heatShown, setHeatShown, heat, guards: frames[Math.round(time / EVERY)]?.guards ?? [] }
}
