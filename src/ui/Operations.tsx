import { useState } from 'react'
import { LESSONS } from '../game/lesson'
import { medalsWon } from '../game/medalBox'
import { readSave } from '../game/saves'
import { texts } from '../i18n/texts'
import { MISSIONS, missionById } from '../shared/mission/missions'
import { BackButton } from './BackButton'
import { Dossier } from './Dossier'
import { MissionList } from './MissionList'

interface Props {
  onPlay: (mission: string) => void
  onShow: (mission: string) => void
  onBack: () => void
}

export const Operations = ({ onPlay, onShow, onBack }: Props) => {
  const [chosen, setChosen] = useState(() => (MISSIONS.find(({ id }) => !medalsWon(id)) ?? MISSIONS[0]!).id)
  // On a small screen, the file covers the list once a mission is picked.
  const [open, setOpen] = useState(false)
  const started = readSave(chosen, 'auto') !== null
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
          {started ? texts.resumeMission : texts.launchMission}
        </button>
        {LESSONS[chosen] && <button onClick={() => onShow(chosen)}>{texts.showMe}</button>}
      </Dossier>
    </div>
  )
}
