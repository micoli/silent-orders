import { MISSIONS } from '../shared/mission/missions'
import { MissionCard } from './MissionCard'

interface Props {
  chosen?: string
  onChoose: (mission: string) => void
}

export const MissionList = ({ chosen, onChoose }: Props) => (
  <div className="missions">
    {MISSIONS.map((mission) => (
      <MissionCard key={mission.id} mission={mission} chosen={mission.id === chosen} onChoose={() => onChoose(mission.id)} />
    ))}
  </div>
)
