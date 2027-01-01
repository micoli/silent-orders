import { useMemo, useState } from 'react'
import { Play } from '../game/play'
import type { Replay } from '../game/replay'
import { ReplayDriver } from '../game/replayDriver'
import { compile } from '../shared/mission/compile'
import { withExtra } from '../shared/mission/extra'
import { missionById } from '../shared/mission/missions'
import { ReplayStage } from './ReplayStage'

interface Props {
  replay: Replay
  onPlay: () => void
  onQuit: () => void
}

export const ReplayView = ({ replay, onPlay, onQuit }: Props) => {
  const [round, setRound] = useState(0)
  const play = useMemo(() => {
    const json = withExtra(missionById(replay.mission)!, replay.extra)
    return new Play(json, new ReplayDriver(compile(json), replay.entries, replay.ticks))
  }, [replay, round])
  if (import.meta.env.DEV) Object.assign(window, { play })
  return <ReplayStage key={round} play={play} onAgain={() => setRound(round + 1)} onPlay={onPlay} onQuit={onQuit} />
}
