import { useEffect, useMemo, useState } from 'react'
import { Play } from '../game/play'
import { readSave } from '../game/saves'
import { TRAINING_YARD } from '../shared/mission/missions'
import { type MissionJson, missionSchema } from '../shared/mission/schema'
import { MissionScreen } from './MissionScreen'

const isTrying = import.meta.env.DEV && new URLSearchParams(location.search).has('try')

export const App = () => {
  const [mission, setMission] = useState<MissionJson | null>(isTrying ? null : TRAINING_YARD)
  const [round, setRound] = useState(0)
  useEffect(() => {
    if (!isTrying) return
    void fetch('/api/draft')
      .then((response) => response.json())
      .then((data) => setMission(missionSchema.parse(data)))
  }, [])
  const play = useMemo(() => mission && new Play(mission, readSave(mission.id, 'auto')), [mission, round])
  if (import.meta.env.DEV) Object.assign(window, { play })
  if (!play) return null
  return (
    <MissionScreen
      key={round}
      play={play}
      onReplay={() => {
        play.abandon()
        setRound(round + 1)
      }}
    />
  )
}
