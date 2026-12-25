import { useSyncExternalStore } from 'react'
import type { Play } from '../game/play'
import { texts } from '../i18n/texts'
import { ActionBar } from './ActionBar'
import { LevelSwitch } from './LevelSwitch'
import { OverlayButtons } from './OverlayButtons'
import { Panel } from './Panel'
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
          <Status alarm={state.alarm} sealed={state.sealed} />
          <ViewButtons play={play} />
        </div>
        <p className="notice" role="status">
          {state.notice ? texts.notices[state.notice] : state.armed && !state.confirming ? texts.notices.missed : ''}
        </p>
        <div className="hud-bottom">
          <TeamBar play={play} team={state.team} selected={state.selected} />
          <div className="hud-actions">
            <div className="hud-tools">
              <LevelSwitch play={play} viewed={state.viewed} levels={state.levels} />
              <OverlayButtons play={play} conesShown={state.conesShown} sightShown={state.sightShown} />
            </div>
            <ActionBar play={play} state={state} />
          </div>
        </div>
      </div>
      {state.paused && !summary && (
        <Panel
          title={state.started ? texts.paused : texts.briefing}
          lines={texts.help}
          button={state.started ? texts.resume : texts.play}
          onButton={() => play.resume()}
        />
      )}
      {summary && (
        <Panel
          title={state.outcome === 'won' ? texts.won : texts.lost}
          lines={texts.summary(summary.seconds, summary.alerts, summary.alarms)}
          button={texts.replay}
          onButton={onReplay}
        />
      )}
    </>
  )
}
