import { medalsWon } from '../game/medalBox'
import { texts } from '../i18n/texts'
import { MISSIONS, PLAYABLE_ERAS } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'

interface Props {
  era: MissionJson['era']
  onChange: (era: MissionJson['era']) => void
  unfinished?: boolean
  // Absent where the list cannot be narrowed to what is left to win.
  onUnfinished?: (unfinished: boolean) => void
}

export const EraTabs = ({ era, onChange, unfinished = false, onUnfinished }: Props) => (
  <nav className="eras">
    {PLAYABLE_ERAS.map((each) => {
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
    {onUnfinished && (
      <button className="unfinished" aria-pressed={unfinished} onClick={() => onUnfinished(!unfinished)}>
        {texts.unfinished}
      </button>
    )}
  </nav>
)
