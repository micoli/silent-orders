import { useMemo, useState } from 'react'
import { Play } from '../game/play'
import { ReplayDriver } from '../game/replayDriver'
import type { Click } from '../playtest/player'
import { compile } from '../shared/mission/compile'
import type { MissionJson } from '../shared/mission/schema'
import { MissionScreen } from './MissionScreen'

interface Props {
  json: MissionJson
  clicks: Click[]
  onQuit: () => void
}

export const SolveGame = ({ json, clicks, onQuit }: Props) => {
  const [round, setRound] = useState(0)
  const play = useMemo(() => {
    const entries = clicks.map(({ tick, who, command }) => ({ tick, deed: { do: 'order' as const, kind: who, command } }))
    return new Play(json, new ReplayDriver(compile(json), entries))
  }, [json, clicks, round])
  if (import.meta.env.DEV) Object.assign(window, { play })
  return <MissionScreen key={round} play={play} onReplay={() => setRound(round + 1)} onQuit={onQuit} />
}
