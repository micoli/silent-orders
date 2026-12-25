import { type ReactNode, useState, useSyncExternalStore } from 'react'
import type { Play } from '../game/play'
import { language, texts } from '../i18n/texts'
import type { SpecialistKind } from '../shared/mission/schema'
import { ABILITIES } from '../shared/world/commands'
import { ActionBar } from './ActionBar'
import { ConfirmMenu } from './ConfirmMenu'
import { Debrief } from './Debrief'
import { LevelSwitch } from './LevelSwitch'
import { OverlayButtons } from './OverlayButtons'
import { Panel } from './Panel'
import { PlanButtons } from './PlanButtons'
import { Rules } from './Rules'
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
  // Present when the mission has a lesson to watch.
  onShow?: () => void
  players?: Partial<Record<SpecialistKind, string>>
  // What a shared game adds above the actions.
  extra?: ReactNode
}

export const MissionScreen = ({ play, onReplay, onQuit, onShow, players, extra }: Props) => {
  const state = useSyncExternalStore(play.subscribe, play.getState)
  const { summary } = state
  const { json } = play
  const [menu, setMenu] = useState(false)
  const pause = () => (state.shared ? setMenu(true) : play.pause())
  useShortcuts(play)
  useWakeLock()
  return (
    <>
      <StageCanvas play={play} />
      {state.alarm && <div className="alarm-edge" />}
      <div className={`hud ${state.paused || summary ? 'resting' : ''}`}>
        <div className="hud-top">
          <Status alarm={state.alarm} sealed={state.sealed} objectives={state.objectives} goals={json.objectives} />
          <div className="hud-corner">
            <SaveButtons play={play} canLoad={state.canLoad} />
            <ViewButtons play={play} onPause={pause} />
          </div>
        </div>
        <p className="notice" role="status">
          {state.notice ? texts.notices[state.notice] : state.armed && !state.confirming ? texts.aim[ABILITIES[state.armed].on] : ''}
        </p>
        <div className="hud-bottom">
          <TeamBar play={play} era={json.era} team={state.team} selected={state.selected} players={players} />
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
      {state.confirming && state.armed && !state.paused && !summary && <ConfirmMenu play={play} ability={state.armed} />}
      {state.paused && !summary && (
        <Panel
          kind="field"
          reference={texts.orderNumber(json.rank)}
          title={state.started ? texts.paused : json.name[language]}
          button={state.started ? texts.resume : texts.inPosition}
          onButton={() => play.resume()}
          others={[
            ...(onShow ? [{ label: texts.showMe, onUse: onShow }] : []),
            ...(state.started && onReplay ? [{ label: texts.restart, onUse: onReplay }] : []),
            { label: state.started ? texts.leave : texts.back, onUse: onQuit },
          ]}
        >
          {!state.started && json.briefing && <p className="briefing">{json.briefing[language]}</p>}
          {!state.started && <p className="hint">{texts.study}</p>}
          <Rules open={state.started || json.rank === 0} />
        </Panel>
      )}
      {menu && !summary && (
        <Panel
          kind="field"
          title={json.name[language]}
          button={texts.resume}
          onButton={() => setMenu(false)}
          others={[...(onReplay ? [{ label: texts.restart, onUse: onReplay }] : []), { label: texts.leave, onUse: onQuit }]}
        >
          <p className="hint">{texts.neverPauses}</p>
          <Rules open />
        </Panel>
      )}
      {summary && <Debrief mission={json} summary={summary} won={state.outcome === 'won'} onReplay={onReplay} onQuit={onQuit} />}
    </>
  )
}
