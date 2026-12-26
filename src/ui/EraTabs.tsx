import { medalsWon } from '../game/medalBox'
import { texts } from '../i18n/texts'
import { MISSIONS } from '../shared/mission/missions'
import { ERAS, type MissionJson } from '../shared/mission/schema'

interface Props {
  era: MissionJson['era']
  onChange: (era: MissionJson['era']) => void
}

export const EraTabs = ({ era, onChange }: Props) => (
  <nav className="eras">
    {ERAS.map((each) => {
      const missions = MISSIONS.filter((mission) => mission.era === each)
      const won = missions.filter(({ id }) => medalsWon(id)).length
      return (
        <button key={each} aria-pressed={each === era} onClick={() => onChange(each)}>
          {texts.eras[each]}{' '}
          <small>
            {won}/{missions.length}
          </small>
        </button>
      )
    })}
  </nav>
)
