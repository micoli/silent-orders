import { useMemo, useState } from 'react'
import { Play } from '../game/play'
import { readSave } from '../game/saves'
import type { MissionJson } from '../shared/mission/schema'
import { MissionScreen } from './MissionScreen'

interface Props {
  json: MissionJson
  onQuit: () => void
}

export const SoloGame = ({ json, onQuit }: Props) => {
  const [round, setRound] = useState(0)
  const play = useMemo(() => new Play(json, readSave(json.id, 'auto')), [json, round])
  if (import.meta.env.DEV) Object.assign(window, { play })
  return (
    <MissionScreen
      key={round}
      play={play}
      onReplay={() => {
        play.abandon()
        setRound(round + 1)
      }}
      onQuit={onQuit}
    />
  )
}
