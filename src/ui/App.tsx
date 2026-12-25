import { useMemo, useState } from 'react'
import { Play } from '../game/play'
import { TRAINING_YARD } from '../shared/mission/missions'
import { MissionScreen } from './MissionScreen'

export const App = () => {
  const [round, setRound] = useState(0)
  const play = useMemo(() => new Play(TRAINING_YARD), [round])
  if (import.meta.env.DEV) Object.assign(window, { play })
  return <MissionScreen key={round} play={play} onReplay={() => setRound(round + 1)} />
}
