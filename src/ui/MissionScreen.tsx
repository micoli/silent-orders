import { useSyncExternalStore } from 'react'
import type { Play } from '../game/play'
import { language, texts } from '../i18n/texts'
import { ABILITIES } from '../shared/world/commands'
import { ActionBar } from './ActionBar'
import { LevelSwitch } from './LevelSwitch'
import { OverlayButtons } from './OverlayButtons'
import { Panel } from './Panel'
import { PlanButtons } from './PlanButtons'
import { SaveButtons } from './SaveButtons'
import { StageCanvas } from './StageCanvas'
import { Status } from './Status'
import { TeamBar } from './TeamBar'
import { useShortcuts } from './useShortcuts'
import { ViewButtons } from './ViewButtons'

interface Props {
  play: Play
  onReplay: () => void
}

export const MissionScreen = ({ play, onReplay }: Props) => {
  const state = useSyncExternalStore(play.subscribe, play.getState)
  const { summary } = state
  useShortcuts(play)
  return (
    <>
      <StageCanvas play={play} />
      <div className="hud">
        <div className="hud-top">
          <Status alarm={state.alarm} sealed={state.sealed} objectives={state.objectives} goals={play.json.objectives} />
          <div className="hud-corner">
            <SaveButtons play={play} canLoad={state.canLoad} />
            <ViewButtons play={play} />
          </div>
        </div>
        <p className="notice" role="status">
          {state.notice ? texts.notices[state.notice] : state.armed && !state.confirming ? texts.aim[ABILITIES[state.armed].on] : ''}
        </p>
        <div className="hud-bottom">
          <TeamBar play={play} team={state.team} selected={state.selected} />
          <div className="hud-actions">
            <div className="hud-tools">
              <LevelSwitch play={play} viewed={state.viewed} levels={state.levels} />
              <PlanButtons play={play} state={state} />
              <OverlayButtons play={play} conesShown={state.conesShown} sightShown={state.sightShown} />
            </div>
            <ActionBar play={play} state={state} />
          </div>
        </div>
      </div>
      {state.paused && !summary && (
        <Panel
          title={state.started ? texts.paused : play.json.name[language]}
          text={play.json.briefing?.[language]}
          lines={texts.help}
          button={state.started ? texts.resume : texts.play}
          onButton={() => play.resume()}
          other={state.started ? { label: texts.restart, onUse: onReplay } : undefined}
        />
      )}
      {summary && (
        <Panel
          title={state.outcome === 'won' ? texts.won : texts.lost}
          lines={texts.summary(summary)}
          button={texts.replay}
          onButton={onReplay}
        />
      )}
    </>
  )
}
