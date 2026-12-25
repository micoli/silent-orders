import { language, texts } from '../i18n/texts'
import type { MissionJson } from '../shared/mission/schema'
import { SPECIALIST_ICONS } from './icons'

interface Props {
  mission: MissionJson
  chosen: boolean
  onChoose: () => void
}

export const MissionCard = ({ mission, chosen, onChoose }: Props) => (
  <button className={`mission ${chosen ? 'on' : ''}`} aria-pressed={chosen} onClick={onChoose}>
    <span className="rank">{mission.rank || '·'}</span>
    <span>
      <strong>{mission.name[language]}</strong>
      <small>
        {texts.eras[mission.era]} {mission.team.map(({ specialist }) => SPECIALIST_ICONS[specialist]).join('')}
      </small>
    </span>
  </button>
)
