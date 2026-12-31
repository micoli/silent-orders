import { medalsWon } from '../game/medalBox'
import { language, texts } from '../i18n/texts'
import { numberInEra, variantOf } from '../shared/mission/missions'
import { rankOf } from '../shared/mission/ranking'
import type { MissionJson } from '../shared/mission/schema'
import { Danger } from './Danger'
import { Medals } from './Medals'
import { ReconMap } from './ReconMap'

interface Props {
  mission: MissionJson
  chosen: boolean
  onChoose: () => void
}

export const MissionCard = ({ mission, chosen, onChoose }: Props) => {
  const won = medalsWon(mission.id)
  const variant = variantOf(mission.id)
  const evolvedWon = variant && medalsWon(variant.id)
  const number = numberInEra(mission)
  return (
    <button className={`mission ${chosen ? 'on' : ''}`} aria-pressed={chosen} onClick={onChoose}>
      <ReconMap mission={mission} />
      {variant && <span className="evolved-mark">{texts.evolved}</span>}
      <span className="caption">
        <strong>{mission.name[language]}</strong>
        <small>
          {number ? `${number}. ` : ''}
          {texts.eras[mission.era]}
        </small>
        <small className="effort">
          <Danger rank={rankOf(mission.id)} />
          <span title={texts.timeToBeat(mission.par)}>{texts.minutes(mission.par)}</span>
        </small>
      </span>
      {won && <span className="stamp won">{texts.done}</span>}
      {evolvedWon && <span className="stamp evolved-won">{texts.done}</span>}
      {won && <Medals earned={won} small />}
    </button>
  )
}
