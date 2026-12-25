import { useMemo, useState } from 'react'
import { LESSONS } from '../game/lesson'
import { Play } from '../game/play'
import { readSave } from '../game/saves'
import type { MissionJson } from '../shared/mission/schema'
import { LessonScreen } from './LessonScreen'
import { MissionScreen } from './MissionScreen'

interface Props {
  json: MissionJson
  // Whether to start with the lesson.
  shown?: boolean
  onQuit: () => void
}

export const SoloGame = ({ json, shown = false, onQuit }: Props) => {
  const [showing, setShowing] = useState(shown)
  const [round, setRound] = useState(0)
  const play = useMemo(() => new Play(json, readSave(json.id, 'auto')), [json, round])
  if (import.meta.env.DEV) Object.assign(window, { play })
  if (showing) return <LessonScreen json={json} onPlay={() => setShowing(false)} onQuit={onQuit} />
  return (
    <MissionScreen
      key={round}
      play={play}
      onReplay={() => {
        play.abandon()
        setRound(round + 1)
      }}
      onShow={
        LESSONS[json.id] &&
        (() => {
          play.pause()
          setShowing(true)
        })
      }
      onQuit={onQuit}
    />
  )
}
