import { useMemo, useState } from 'react'
import { LESSONS } from '../game/lesson'
import { LocalDriver } from '../game/localDriver'
import { Play } from '../game/play'
import { gameOf } from '../game/saves'
import { compile } from '../shared/mission/compile'
import { withExtra } from '../shared/mission/extra'
import type { MissionJson, SpecialistKind } from '../shared/mission/schema'
import { LessonScreen } from './LessonScreen'
import { MissionScreen } from './MissionScreen'

interface Props {
  json: MissionJson
  // Who comes along on top of the team of the mission.
  extra?: SpecialistKind | null
  // Whether to start with the lesson.
  shown?: boolean
  // Whether to open with the introduction.
  introduced?: boolean
  onQuit: () => void
}

export const SoloGame = ({ json, extra = null, shown = false, introduced = true, onQuit }: Props) => {
  const [showing, setShowing] = useState(shown)
  const [round, setRound] = useState(0)
  const play = useMemo(() => {
    const joined = withExtra(json, extra)
    return new Play(joined, new LocalDriver(compile(joined), gameOf(json.id, extra)), introduced && !shown && round === 0)
  }, [json, extra, round])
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
