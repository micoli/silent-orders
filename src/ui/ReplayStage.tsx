import { useSyncExternalStore } from 'react'
import type { Play } from '../game/play'
import { language, texts } from '../i18n/texts'
import { LevelSwitch } from './LevelSwitch'
import { Panel } from './Panel'
import { ReplayControls } from './ReplayControls'
import { StageCanvas } from './StageCanvas'
import { Status } from './Status'
import { TeamBar } from './TeamBar'
import { useEscape } from './useEscape'
import { useWakeLock } from './useWakeLock'

interface Props {
  play: Play
  onAgain: () => void
  onPlay: () => void
  onQuit: () => void
}

export const ReplayStage = ({ play, onAgain, onPlay, onQuit }: Props) => {
  const state = useSyncExternalStore(play.subscribe, play.getState)
  const { json } = play
  const { pace, over, progress } = state.replay!
  useEscape(onQuit)
  useWakeLock()
  return (
    <>
      <StageCanvas play={play} />
      {state.alarm && <div className="alarm-edge" />}
      <div className={`hud ${over ? 'resting' : ''}`}>
        <div className="hud-top">
          <Status
            alarm={state.alarm}
            sealed={state.sealed}
            objectives={state.objectives}
            goals={json.objectives}
            radio={state.radio}
            events={json.events}
          />
          <ReplayControls play={play} paused={state.paused} pace={pace} progress={progress} onQuit={onQuit} />
        </div>
        <LevelSwitch play={play} viewed={state.viewed} levels={state.levels} team={state.team} />
        <div className="hud-bottom">
          <TeamBar play={play} era={json.era} faction={json.faction} team={state.team} selection={state.selection} />
        </div>
      </div>
      {over && (
        <Panel
          kind="field"
          reference={texts.watchReplay}
          title={json.name[language]}
          button={texts.playMission}
          onButton={onPlay}
          others={[
            { icon: 'restart', label: texts.watchReplay, onUse: onAgain },
            { icon: 'back', label: texts.back, onUse: onQuit },
          ]}
        >
          {over === 'stale' ? <p role="alert">{texts.replayStale}</p> : <p className="stamp big won">{texts.won}</p>}
        </Panel>
      )}
    </>
  )
}
