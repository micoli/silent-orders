import { useState } from 'react'
import { medalsWon } from '../game/medalBox'
import { language, texts } from '../i18n/texts'
import { MISSIONS } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'
import { EraSelect } from './EraSelect'
import { EraTabs } from './EraTabs'
import { KindSelect } from './KindSelect'
import { MissionCard } from './MissionCard'
import { isOfAllKinds, type MissionKind, matches, wordsOf } from './missionSearch'

interface Props {
  chosen: string
  era: MissionJson['era']
  onEra: (era: MissionJson['era']) => void
  onChoose: (mission: string) => void
  unfinished?: boolean
  onUnfinished?: (unfinished: boolean) => void
}

// Stable, so that ticking a box does not give the focus back to the field.
const focus = (field: HTMLInputElement | null) => field?.focus()

export const MissionList = ({ chosen, era, onEra, onChoose, unfinished = false, onUnfinished }: Props) => {
  // Null while the search field is closed.
  const [query, setQuery] = useState<string | null>(null)
  const [searchedEra, setSearchedEra] = useState<MissionJson['era']>()
  const [kinds, setKinds] = useState<MissionKind[]>([])
  // Open without a query when the address already narrows the list, so as not to take the focus.
  const searching = query !== null || unfinished
  const words = wordsOf(query ?? '')
  // A search looks through every era unless one is picked; without one, the list keeps to the era of the tab.
  const listed = MISSIONS.filter((mission) =>
    searching
      ? matches(mission, words, language) &&
        isOfAllKinds(mission, kinds) &&
        (!searchedEra || mission.era === searchedEra) &&
        !(unfinished && medalsWon(mission.id))
      : mission.era === era,
  )
  const reset = (query: string | null) => {
    setQuery(query)
    setSearchedEra(undefined)
    setKinds([])
  }
  const search = (open: boolean) => {
    reset(open ? '' : null)
    if (!open) onUnfinished?.(false)
  }
  return (
    <div className="mission-list">
      {searching && (
        <div className="search" onKeyDown={(event) => event.key === 'Escape' && search(false)}>
          <input
            ref={query === null ? undefined : focus}
            type="search"
            aria-label={texts.searchMissions}
            placeholder={texts.searchMissions}
            value={query ?? ''}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className="criteria">
            <EraSelect era={searchedEra} onChange={setSearchedEra} />
            <KindSelect checked={kinds} onChange={setKinds} />
            {onUnfinished && (
              <label className="check">
                <input type="checkbox" checked={unfinished} onChange={(event) => onUnfinished(event.target.checked)} />
                {texts.unfinished}
              </label>
            )}
          </div>
        </div>
      )}
      <EraTabs
        era={searching ? undefined : era}
        onChange={(each) => {
          reset(null)
          onEra(each)
        }}
        searching={searching}
        onSearching={search}
      />
      <div key={searching ? 'search' : era} className="missions">
        {listed.map((mission) => (
          <MissionCard key={mission.id} mission={mission} chosen={mission.id === chosen} onChoose={() => onChoose(mission.id)} />
        ))}
        {!listed.length && <p>{texts.noMissionFound}</p>}
      </div>
    </div>
  )
}
