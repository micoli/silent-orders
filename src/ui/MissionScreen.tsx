import { type ReactNode, useState, useSyncExternalStore } from 'react'
import type { Play } from '../game/play'
import { language, texts } from '../i18n/texts'
import type { SpecialistKind } from '../shared/mission/schema'
import { ABILITIES } from '../shared/world/commands'
import { ActionBar } from './ActionBar'
import { LevelSwitch } from './LevelSwitch'
import { Medals } from './Medals'
import { OverlayButtons } from './OverlayButtons'
import { Panel } from './Panel'
import { PlanButtons } from './PlanButtons'
import { SaveButtons } from './SaveButtons'
import { StageCanvas } from './StageCanvas'
import { Status } from './Status'
import { TeamBar } from './TeamBar'
import { useShortcuts } from './useShortcuts'
import { useWakeLock } from './useWakeLock'
import { ViewButtons } from './ViewButtons'

interface Props {
  play: Play
  // Absent when only the host may.
  onReplay?: () => void
  onQuit: () => void
  players?: Partial<Record<SpecialistKind, string>>
  // What a shared game adds above the actions.
  extra?: ReactNode
}

export const MissionScreen = ({ play, onReplay, onQuit, players, extra }: Props) => {
  const state = useSyncExternalStore(play.subscribe, play.getState)
  const { summary } = state
  const [menu, setMenu] = useState(false)
  const pause = () => (state.shared ? setMenu(true) : play.pause())
  useShortcuts(play)
  useWakeLock()
  return (
    <>
      <StageCanvas play={play} />
      <div className="hud">
        <div className="hud-top">
          <Status alarm={state.alarm} sealed={state.sealed} objectives={state.objectives} goals={play.json.objectives} />
          <div className="hud-corner">
            <SaveButtons play={play} canLoad={state.canLoad} />
            <ViewButtons play={play} onPause={pause} />
          </div>
        </div>
        <p className="notice" role="status">
          {state.notice ? texts.notices[state.notice] : state.armed && !state.confirming ? texts.aim[ABILITIES[state.armed].on] : ''}
        </p>
        <div className="hud-bottom">
          <TeamBar play={play} team={state.team} selected={state.selected} players={players} />
          <div className="hud-actions">
            <div className="hud-tools">
              <LevelSwitch play={play} viewed={state.viewed} levels={state.levels} />
              <PlanButtons play={play} state={state} />
              <OverlayButtons play={play} conesShown={state.conesShown} sightShown={state.sightShown} />
            </div>
            {extra}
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
          others={[
            ...(state.started && onReplay ? [{ label: texts.restart, onUse: onReplay }] : []),
            { label: state.started ? texts.leave : texts.back, onUse: onQuit },
          ]}
        />
      )}
      {menu && !summary && (
        <Panel
          title={play.json.name[language]}
          text={texts.neverPauses}
          lines={texts.help}
          button={texts.resume}
          onButton={() => setMenu(false)}
          others={[...(onReplay ? [{ label: texts.restart, onUse: onReplay }] : []), { label: texts.leave, onUse: onQuit }]}
        />
      )}
      {summary && (
        <Panel
          title={state.outcome === 'won' ? texts.won : texts.lost}
          lines={texts.summary(summary)}
          button={onReplay ? texts.replay : texts.waitingHost}
          onButton={onReplay}
          others={[{ label: texts.back, onUse: onQuit }]}
        >
          {state.outcome === 'won' && <Medals earned={summary.medals} />}
        </Panel>
      )}
    </>
  )
}
