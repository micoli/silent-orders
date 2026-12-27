import { medalsWon } from '../game/medalBox'
import { MISSIONS } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'
import { EraTabs } from './EraTabs'
import { MissionCard } from './MissionCard'

interface Props {
  chosen: string
  era: MissionJson['era']
  onEra: (era: MissionJson['era']) => void
  onChoose: (mission: string) => void
  unfinished?: boolean
  onUnfinished?: (unfinished: boolean) => void
}

export const MissionList = ({ chosen, era, onEra, onChoose, unfinished = false, onUnfinished }: Props) => (
  <div className="mission-list">
    <EraTabs era={era} onChange={onEra} unfinished={unfinished} onUnfinished={onUnfinished} />
    <div key={era} className="missions">
      {MISSIONS.filter((mission) => mission.era === era && !(unfinished && medalsWon(mission.id))).map((mission) => (
        <MissionCard key={mission.id} mission={mission} chosen={mission.id === chosen} onChoose={() => onChoose(mission.id)} />
      ))}
    </div>
  </div>
)
