import { medalsWon } from '../game/medalBox'
import { texts } from '../i18n/texts'
import { MISSIONS, PLAYABLE_ERAS } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'
import { Icon } from './Icon'

interface Props {
  // Absent while the list shows missions of every era.
  era?: MissionJson['era']
  onChange: (era: MissionJson['era']) => void
  searching: boolean
  onSearching: (searching: boolean) => void
}

export const EraTabs = ({ era, onChange, searching, onSearching }: Props) => (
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
    <button className="search-toggle" aria-label={texts.searchMissions} aria-pressed={searching} onClick={() => onSearching(!searching)}>
      <Icon name="search" />
    </button>
  </nav>
)
