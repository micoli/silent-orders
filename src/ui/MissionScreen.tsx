import { type ReactNode, useState, useSyncExternalStore } from 'react'
import type { Play } from '../game/play'
import { aimHint, language, texts } from '../i18n/texts'
import { isTraining } from '../shared/mission/missions'
import type { SpecialistKind } from '../shared/mission/schema'
import { ABILITIES } from '../shared/world/commands'
import { ActionBar } from './ActionBar'
import { Briefing } from './Briefing'
import { ConfirmMenu } from './ConfirmMenu'
import { canExportGame } from './canExportGame'
import { Debrief } from './Debrief'
import { exportGame } from './exportGame'
import { IntroOverlay } from './IntroOverlay'
import { LeavePanel } from './LeavePanel'
import { LevelSwitch } from './LevelSwitch'
import { MissionFile } from './MissionFile'
import { swap } from './navigation'
import { ObjectiveList } from './ObjectiveList'
import { OverlayButtons } from './OverlayButtons'
import { orderReference } from './orderReference'
import { Panel } from './Panel'
import { PlanButtons } from './PlanButtons'
import { PlanPanel } from './PlanPanel'
import { RestartPanel } from './RestartPanel'
import { Rules } from './Rules'
import { SaveButtons } from './SaveButtons'
import { SavesPanel } from './SavesPanel'
import { SoundControls } from './SoundControls'
import { StageCanvas } from './StageCanvas'
import { Status } from './Status'
import { TeamBar } from './TeamBar'
import { TextSizeButtons } from './TextSizeButtons'
import { useReplayActions } from './useReplayActions'
import { useShortcuts } from './useShortcuts'
import { useTapAside } from './useTapAside'
import { useWakeLock } from './useWakeLock'
import { ViewButtons } from './ViewButtons'

interface Props {
  play: Play
  // Absent when only the host may.
  onReplay?: (keepPlan: boolean) => void
  onQuit: () => void
  // Present when the mission has a lesson to watch.
  onShow?: () => void
  players?: Partial<Record<SpecialistKind, string>>
  // What a shared game adds above the actions.
  extra?: ReactNode
  // The proposal the players of a shared game vote on.
  vote?: ReactNode
}

export const MissionScreen = ({ play, onReplay, onQuit, onShow, players, extra, vote }: Props) => {
  const state = useSyncExternalStore(play.subscribe, play.getState)
  const { summary } = state
  const { json } = play
  // Includes the hidden objectives once revealed.
  const goals = state.objectives.map(({ index, laid }) => ({ ...json.objectives[index]!, hidden: false, laid }))
  const [menu, setMenu] = useState(false)
  const pause = () => (state.shared ? setMenu(true) : play.pause())
  // Whether time goes on again once the saves are closed.
  const [browsing, setBrowsing] = useState<{ thenResume: boolean } | null>(null)
  const browse = () => {
    setBrowsing({ thenResume: !state.shared && !state.paused && !summary })
    play.pause()
  }
  const closeSaves = () => {
    if (browsing?.thenResume) play.resume()
    setBrowsing(null)
  }
  const toSaves = state.saves.saves.length > 0 ? [{ icon: 'load' as const, label: texts.saves, onUse: browse }] : []
  const [reading, setReading] = useState(false)
  const toFile = { icon: 'file' as const, label: texts.missionFile, onUse: () => setReading(true) }
  // In a shared game, only the host can replay, and takes everyone along when leaving.
  const leaveOutcome = !state.shared ? texts.leaveAlone : onReplay ? texts.leaveAsHost : texts.leaveShared
  const [leaving, setLeaving] = useState(false)
  const closePause = state.paused ? (state.started ? () => play.resume() : null) : menu ? () => setMenu(false) : null
  const aimed = state.armed ? !state.confirming && ABILITIES[state.armed].on : state.plan.retargeting && 'ground'
  const [restarting, setRestarting] = useState(false)
  const restart = (keepPlan: boolean) => {
    setRestarting(false)
    setBrowsing(null)
    setMenu(false)
    onReplay?.(keepPlan)
  }
  const askRestart = onReplay && (() => (state.plan.keepable ? setRestarting(true) : restart(false)))
  const covered = !!browsing || reading || leaving || restarting || !!state.intro || !!summary
  const escape = () => {
    if (summary) return
    if (closePause) return closePause()
    if (state.armed || state.plan.retargeting) return play.cancel()
    if (state.plan.chosen !== null) return play.chooseItem(null)
    pause()
  }
  useShortcuts(play, !browsing && !reading && !leaving && !restarting && !state.intro, escape)
  useTapAside(play, covered ? null : closePause)
  useWakeLock()
  // Replaces the game, so that going back does not start it again.
  const replayActions = useReplayActions(play.record, swap)
  return (
    <>
      <StageCanvas play={play} />
      {state.alarm && <div className="alarm-edge" />}
      <div className={`hud ${state.paused || state.intro || summary ? 'resting' : ''}`}>
        <div className="hud-top">
          <Status
            alarm={state.alarm}
            sealed={state.sealed}
            objectives={state.objectives}
            goals={json.objectives}
            radio={state.radio}
            events={json.events}
          />
          <div className="hud-corner">
            <SaveButtons play={play} empty={!state.saves.saves.length} onBrowse={browse} />
            <ViewButtons play={play} chasing={state.chasing} onPause={pause} />
          </div>
        </div>
        <p className="notice" role="status">
          {state.notice
            ? texts.notices[state.notice]
            : state.found
              ? texts.found(state.found, json.era)
              : aimed
                ? aimHint(aimed, json.era)
                : ''}
        </p>
        <LevelSwitch play={play} viewed={state.viewed} levels={state.levels} team={state.team} />
        {(state.planning || state.plan.items.length > 0) && <PlanPanel play={play} state={state} objectives={json.objectives} />}
        <div className="hud-bottom">
          <TeamBar play={play} era={json.era} faction={json.faction} team={state.team} selection={state.selection} players={players} />
          <div className="hud-actions">
            <div className="hud-tools">
              <PlanButtons play={play} state={state} />
              <OverlayButtons play={play} conesShown={state.conesShown} sightShown={state.sightShown} />
            </div>
            {vote}
            {extra}
            <ActionBar play={play} state={state} />
          </div>
        </div>
      </div>
      {state.confirming && state.armed && !state.paused && !summary && <ConfirmMenu play={play} ability={state.armed} />}
      {state.intro && <IntroOverlay play={play} subject={state.intro} />}
      {state.paused && !state.intro && !summary && !browsing && !reading && !leaving && !restarting && (
        <Panel
          kind="field"
          reference={orderReference(json)}
          title={state.started ? texts.paused : json.name[language]}
          button={state.started ? texts.resume : texts.inPosition}
          onButton={() => play.resume()}
          others={[
            toFile,
            ...toSaves,
            ...(onShow ? [{ icon: 'play' as const, label: texts.showMe, onUse: onShow }] : []),
            ...(canExportGame && state.started && !state.shared
              ? [{ icon: 'save' as const, label: texts.exportGame, onUse: () => exportGame(play) }]
              : []),
            ...(state.started && askRestart ? [{ icon: 'restart' as const, label: texts.restart, onUse: askRestart }] : []),
            {
              icon: state.started ? 'leave' : 'back',
              label: state.started ? texts.leave : texts.back,
              onUse: state.started ? () => setLeaving(true) : onQuit,
            },
          ]}
        >
          <TextSizeButtons />
          {!state.started && <Briefing mission={json} />}
          <ObjectiveList goals={goals} />
          {!state.started && <p className="hint">{texts.study}</p>}
          <SoundControls />
          <Rules mission={json} open={state.started || isTraining(json)} />
        </Panel>
      )}
      {menu && !summary && !browsing && !reading && !leaving && !restarting && (
        <Panel
          kind="field"
          title={json.name[language]}
          button={texts.resume}
          onButton={() => setMenu(false)}
          others={[
            toFile,
            ...toSaves,
            ...(askRestart ? [{ icon: 'restart' as const, label: texts.restart, onUse: askRestart }] : []),
            { icon: 'leave', label: texts.leave, onUse: () => setLeaving(true) },
          ]}
        >
          <TextSizeButtons />
          <p className="hint">{texts.neverPauses}</p>
          <ObjectiveList goals={goals} />
          <SoundControls />
          <Rules mission={json} open />
        </Panel>
      )}
      {leaving && !summary && <LeavePanel outcome={leaveOutcome} onLeave={onQuit} onCancel={() => setLeaving(false)} />}
      {reading && !summary && !browsing && <MissionFile mission={json} onClose={() => setReading(false)} />}
      {restarting && <RestartPanel onRestart={restart} onCancel={() => setRestarting(false)} />}
      {summary && !browsing && !restarting && (
        <Debrief
          mission={json}
          summary={summary}
          won={state.outcome === 'won'}
          onReplay={askRestart}
          onBrowse={toSaves[0]?.onUse}
          onQuit={onQuit}
          replayActions={replayActions}
        >
          {vote}
        </Debrief>
      )}
      {browsing && !restarting && (
        <SavesPanel
          mission={json}
          saves={state.saves}
          loadLabel={state.shared ? texts.propose : undefined}
          onRestart={askRestart}
          onLoad={(save) => {
            play.load(save)
            setMenu(false)
            setBrowsing(null)
          }}
          onRename={(save, name) => play.renameSave(save, name)}
          onRemove={onReplay && ((save) => play.removeSave(save))}
          onClose={closeSaves}
        >
          {vote}
        </SavesPanel>
      )}
    </>
  )
}
