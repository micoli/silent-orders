import { medalsWon } from '../game/medalBox'
import { language, texts } from '../i18n/texts'
import type { MissionJson } from '../shared/mission/schema'
import { SPECIALIST_ICONS } from './icons'
import { Medals } from './Medals'

interface Props {
  mission: MissionJson
  chosen: boolean
  onChoose: () => void
}

export const MissionCard = ({ mission, chosen, onChoose }: Props) => {
  const won = medalsWon(mission.id)
  return (
    <button className={`mission ${chosen ? 'on' : ''}`} aria-pressed={chosen} onClick={onChoose}>
      <span className="rank">{mission.rank || '·'}</span>
      <span>
        <strong>{mission.name[language]}</strong>
        <small>
          {texts.eras[mission.era]} {mission.team.map(({ specialist }) => SPECIALIST_ICONS[specialist]).join('')}
        </small>
      </span>
      {won && <Medals earned={won} small />}
    </button>
  )
}
