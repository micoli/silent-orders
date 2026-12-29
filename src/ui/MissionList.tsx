import { useState } from 'react'
import { medalsWon } from '../game/medalBox'
import { language, texts } from '../i18n/texts'
import { MISSIONS } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'
import { EraTabs } from './EraTabs'
import { MissionCard } from './MissionCard'
import { matches, wordsOf } from './missionSearch'

interface Props {
  chosen: string
  era: MissionJson['era']
  onEra: (era: MissionJson['era']) => void
  onChoose: (mission: string) => void
  unfinished?: boolean
  onUnfinished?: (unfinished: boolean) => void
}

export const MissionList = ({ chosen, era, onEra, onChoose, unfinished = false, onUnfinished }: Props) => {
  // Null while the search field is closed.
  const [query, setQuery] = useState<string | null>(null)
  const words = wordsOf(query ?? '')
  // A search looks through every era; without one, the list keeps to the era of the tab.
  const listed = MISSIONS.filter(
    (mission) => (words.length ? matches(mission, words, language) : mission.era === era) && !(unfinished && medalsWon(mission.id)),
  )
  return (
    <div className="mission-list">
      {query !== null && (
        <input
          ref={(field) => field?.focus()}
          type="search"
          aria-label={texts.searchMissions}
          placeholder={texts.searchMissions}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => event.key === 'Escape' && setQuery(null)}
        />
      )}
      <EraTabs
        era={words.length ? undefined : era}
        onChange={(each) => {
          setQuery(null)
          onEra(each)
        }}
        searching={query !== null}
        onSearching={(searching) => setQuery(searching ? '' : null)}
        unfinished={unfinished}
        onUnfinished={onUnfinished}
      />
      <div key={words.length ? 'search' : era} className="missions">
        {listed.map((mission) => (
          <MissionCard key={mission.id} mission={mission} chosen={mission.id === chosen} onChoose={() => onChoose(mission.id)} />
        ))}
        {!listed.length && <p>{texts.noMissionFound}</p>}
      </div>
    </div>
  )
}
