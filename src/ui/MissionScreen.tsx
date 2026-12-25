import { useSyncExternalStore } from 'react'
import type { Play } from '../game/play'
import { texts } from '../i18n/texts'
import { ActionBar } from './ActionBar'
import { ExtractedPanel } from './ExtractedPanel'
import { LevelSwitch } from './LevelSwitch'
import { StageCanvas } from './StageCanvas'
import { TeamBar } from './TeamBar'
import { useShortcuts } from './useShortcuts'
import { ViewButtons } from './ViewButtons'

interface Props {
  play: Play
  onReplay: () => void
}

export const MissionScreen = ({ play, onReplay }: Props) => {
  const state = useSyncExternalStore(play.subscribe, play.getState)
  useShortcuts(play)
  return (
    <>
      <StageCanvas play={play} />
      <div className="hud">
        <div className="hud-top">
          <p className="objective">{texts.objective}</p>
          <ViewButtons play={play} />
        </div>
        <p className="notice" role="status">
          {state.unreachable ? texts.unreachable : ''}
        </p>
        <div className="hud-bottom">
          <TeamBar play={play} team={state.team} selected={state.selected} />
          <div className="hud-actions">
            <LevelSwitch play={play} viewed={state.viewed} levels={state.levels} />
            <ActionBar play={play} crawling={state.team[state.selected]!.crawling} sightShown={state.sightShown} />
          </div>
        </div>
      </div>
      {state.extracted && <ExtractedPanel onReplay={onReplay} />}
    </>
  )
}
