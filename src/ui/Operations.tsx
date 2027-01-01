import { useMemo, useState } from 'react'
import { chosenExtra, keepExtra } from '../game/extraChoice'
import { LESSONS } from '../game/lesson'
import { medalsWon } from '../game/medalBox'
import { keptReplay } from '../game/replay'
import { gameOf } from '../game/saves'
import { texts } from '../i18n/texts'
import { MISSIONS, missionById } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'
import { baseIdOf } from '../shared/mission/variant'
import { BackButton } from './BackButton'
import { Dossier } from './Dossier'
import { Icon } from './Icon'
import { MissionList } from './MissionList'
import { open } from './navigation'
import { SavesPanel } from './SavesPanel'
import { useKeptSaves } from './useKeptSaves'
import { useReplayActions } from './useReplayActions'
import { VariantSwitch } from './VariantSwitch'

interface Props {
  // The mission of the address, whose file is open.
  picked?: string
  era: MissionJson['era']
  onEra: (era: MissionJson['era']) => void
  // Whether the list is narrowed to what is left to win.
  unfinished?: boolean
  onUnfinished: (unfinished: boolean) => void
  onPick: (mission: string) => void
  onUnpick: () => void
  onPlay: (mission: string) => void
  onShow: (mission: string) => void
  onBack: () => void
}

export const Operations = ({ picked, era, onEra, unfinished, onUnfinished, onPick, onUnpick, onPlay, onShow, onBack }: Props) => {
  const ofEra = MISSIONS.filter((mission) => mission.era === era)
  const chosen = picked ?? (ofEra.find(({ id }) => !medalsWon(id)) ?? ofEra[0]!).id
  const mission = missionById(chosen)!
  const [, setExtras] = useState(0)
  const extra = chosenExtra(mission)
  const [browsing, setBrowsing] = useState(false)
  const { saves, choose, rename, remove } = useKeptSaves(gameOf(chosen, extra))
  const game = gameOf(chosen, extra)
  const replayActions = useReplayActions(
    useMemo(() => keptReplay(game), [game]),
    open,
  )
  // On a small screen, the file covers the list once a mission is picked.
  return (
    <div className={`screen operations ${picked ? 'open' : ''}`}>
      <header>
        <BackButton onUse={picked ? onUnpick : onBack} />
        <h1>{texts.operations}</h1>
      </header>
      <MissionList
        chosen={baseIdOf(chosen)}
        era={era}
        onEra={onEra}
        unfinished={unfinished}
        onUnfinished={onUnfinished}
        onChoose={onPick}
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
        <VariantSwitch chosen={chosen} onChoose={onPick} />
        <button className="main" onClick={() => onPlay(chosen)}>
          {saves.current !== null ? texts.resumeMission : texts.launchMission}
        </button>
        {saves.saves.length > 0 && <button onClick={() => setBrowsing(true)}>{texts.saves}</button>}
        {replayActions.map(({ icon, label, onUse }) => (
          <button key={label} onClick={onUse}>
            <Icon name={icon} /> {label}
          </button>
        ))}
        {LESSONS[chosen] && <button onClick={() => onShow(chosen)}>{texts.showMe}</button>}
      </Dossier>
      {browsing && (
        <SavesPanel
          mission={mission}
          saves={saves}
          onRestart={() => {
            choose(null)
            onPlay(chosen)
          }}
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
