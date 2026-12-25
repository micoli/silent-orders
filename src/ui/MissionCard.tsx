import { medalsWon } from '../game/medalBox'
import { language, texts } from '../i18n/texts'
import type { MissionJson } from '../shared/mission/schema'
import { Medals } from './Medals'
import { ReconMap } from './ReconMap'

interface Props {
  mission: MissionJson
  chosen: boolean
  onChoose: () => void
}

export const MissionCard = ({ mission, chosen, onChoose }: Props) => {
  const won = medalsWon(mission.id)
  return (
    <button className={`mission ${chosen ? 'on' : ''}`} aria-pressed={chosen} onClick={onChoose}>
      <ReconMap mission={mission} />
      <span className="caption">
        <strong>{mission.name[language]}</strong>
        <small>
          {mission.rank ? `${mission.rank}. ` : ''}
          {texts.eras[mission.era]}
        </small>
      </span>
      {won && <span className="stamp won">{texts.done}</span>}
      {won && <Medals earned={won} small />}
    </button>
  )
}
