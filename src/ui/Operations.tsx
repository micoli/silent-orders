import { useState } from 'react'
import { LESSONS } from '../game/lesson'
import { medalsWon } from '../game/medalBox'
import { texts } from '../i18n/texts'
import { MISSIONS, missionById } from '../shared/mission/missions'
import { BackButton } from './BackButton'
import { Dossier } from './Dossier'
import { MissionList } from './MissionList'
import { SavesPanel } from './SavesPanel'
import { useKeptSaves } from './useKeptSaves'

interface Props {
  onPlay: (mission: string) => void
  onShow: (mission: string) => void
  onBack: () => void
}

export const Operations = ({ onPlay, onShow, onBack }: Props) => {
  const [chosen, setChosen] = useState(() => (MISSIONS.find(({ id }) => !medalsWon(id)) ?? MISSIONS[0]!).id)
  // On a small screen, the file covers the list once a mission is picked.
  const [open, setOpen] = useState(false)
  const [browsing, setBrowsing] = useState(false)
  const { saves, choose, rename, remove } = useKeptSaves(chosen)
  return (
    <div className={`screen operations ${open ? 'open' : ''}`}>
      <header>
        <BackButton onUse={() => (open ? setOpen(false) : onBack())} />
        <h1>{texts.operations}</h1>
      </header>
      <MissionList
        chosen={chosen}
        onChoose={(id) => {
          setChosen(id)
          setOpen(true)
        }}
      />
      <Dossier key={chosen} mission={missionById(chosen)!}>
        <button className="main" onClick={() => onPlay(chosen)}>
          {saves.current !== null ? texts.resumeMission : texts.launchMission}
        </button>
        {saves.saves.length > 0 && <button onClick={() => setBrowsing(true)}>{texts.saves}</button>}
        {LESSONS[chosen] && <button onClick={() => onShow(chosen)}>{texts.showMe}</button>}
      </Dossier>
      {browsing && (
        <SavesPanel
          mission={missionById(chosen)!}
          saves={saves}
          onLoad={(save) => {
            choose(save)
            onPlay(chosen)
          }}
          onRename={rename}
          onRemove={remove}
          onClose={() => setBrowsing(false)}
        />
      )}
    </div>
  )
}
