import { medalsWon } from '../game/medalBox'
import { texts } from '../i18n/texts'
import { MISSIONS, PLAYABLE_ERAS } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'
import { Icon } from './Icon'

interface Props {
  // Absent while the list shows missions of every era.
  era?: MissionJson['era']
  onChange: (era: MissionJson['era']) => void
  unfinished?: boolean
  // Absent where the list cannot be narrowed to what is left to win.
  onUnfinished?: (unfinished: boolean) => void
  searching: boolean
  onSearching: (searching: boolean) => void
}

export const EraTabs = ({ era, onChange, unfinished = false, onUnfinished, searching, onSearching }: Props) => (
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
    <span className="list-tools">
      <button aria-label={texts.searchMissions} aria-pressed={searching} onClick={() => onSearching(!searching)}>
        <Icon name="search" />
      </button>
      {onUnfinished && (
        <button aria-pressed={unfinished} onClick={() => onUnfinished(!unfinished)}>
          {texts.unfinished}
        </button>
      )}
    </span>
  </nav>
)
