import { useState } from 'react'
import { MISSIONS, missionById } from '../shared/mission/missions'
import { EraTabs } from './EraTabs'
import { MissionCard } from './MissionCard'

interface Props {
  chosen: string
  onChoose: (mission: string) => void
}

export const MissionList = ({ chosen, onChoose }: Props) => {
  const [era, setEra] = useState(() => missionById(chosen)!.era)
  return (
    <div className="mission-list">
      <EraTabs era={era} onChange={setEra} />
      <div key={era} className="missions">
        {MISSIONS.filter((mission) => mission.era === era).map((mission) => (
          <MissionCard key={mission.id} mission={mission} chosen={mission.id === chosen} onChoose={() => onChoose(mission.id)} />
        ))}
      </div>
    </div>
  )
}
