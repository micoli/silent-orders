import { useState } from 'react'
import { chosenExtra, keepExtra } from '../game/extraChoice'
import { LESSONS } from '../game/lesson'
import { medalsWon } from '../game/medalBox'
import { gameOf } from '../game/saves'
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
  const mission = missionById(chosen)!
  const [, setExtras] = useState(0)
  const extra = chosenExtra(mission)
  const [browsing, setBrowsing] = useState(false)
  const { saves, choose, rename, remove } = useKeptSaves(gameOf(chosen, extra))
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
      <Dossier
        key={chosen}
        mission={mission}
        extra={extra}
        onExtra={(kind) => {
          keepExtra(chosen, kind)
          setExtras((changes) => changes + 1)
        }}
      >
        <button className="main" onClick={() => onPlay(chosen)}>
          {saves.current !== null ? texts.resumeMission : texts.launchMission}
        </button>
        {saves.saves.length > 0 && <button onClick={() => setBrowsing(true)}>{texts.saves}</button>}
        {LESSONS[chosen] && <button onClick={() => onShow(chosen)}>{texts.showMe}</button>}
      </Dossier>
      {browsing && (
        <SavesPanel
          mission={mission}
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
