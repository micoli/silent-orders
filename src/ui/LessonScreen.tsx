import { useMemo, useState, useSyncExternalStore } from 'react'
import { LESSONS, LessonDriver } from '../game/lesson'
import { Play } from '../game/play'
import { language, texts } from '../i18n/texts'
import { compile } from '../shared/mission/compile'
import type { MissionJson } from '../shared/mission/schema'
import { ActionBar } from './ActionBar'
import { ConfirmMenu } from './ConfirmMenu'
import { LessonCard } from './LessonCard'
import { Medals } from './Medals'
import { Panel } from './Panel'
import { StageCanvas } from './StageCanvas'
import { Status } from './Status'
import { TeamBar } from './TeamBar'
import { useLessonKeys } from './useLessonKeys'
import { useWakeLock } from './useWakeLock'

interface Props {
  json: MissionJson
  onPlay: () => void
  onQuit: () => void
}

export const LessonScreen = ({ json, onPlay, onQuit }: Props) => {
  const [round, setRound] = useState(0)
  const play = useMemo(() => new Play(json, new LessonDriver(compile(json), LESSONS[json.id]!)), [json, round])
  const state = useSyncExternalStore(play.subscribe, play.getState)
  const { summary, lesson } = state
  useLessonKeys(play, onPlay)
  useWakeLock()
  if (import.meta.env.DEV) Object.assign(window, { play })
  return (
    <>
      <StageCanvas key={round} play={play} />
      <div className={`hud showing ${summary ? 'resting' : ''}`} inert>
        <div className="hud-top">
          <Status
            alarm={state.alarm}
            sealed={state.sealed}
            objectives={state.objectives}
            goals={json.objectives}
            radio={state.radio}
            events={json.events}
          />
        </div>
        <div className="hud-bottom">
          <TeamBar play={play} era={json.era} faction={json.faction} team={state.team} selection={state.selection} />
          <div className="hud-actions">
            <ActionBar play={play} state={state} />
          </div>
        </div>
      </div>
      {state.confirming && state.armed && (
        <div inert>
          <ConfirmMenu play={play} ability={state.armed} />
        </div>
      )}
      {!summary && <LessonCard play={play} lesson={lesson!} paused={state.paused} onLeave={onPlay} />}
      {summary && (
        <Panel
          title={json.name[language]}
          reference={texts.lesson}
          button={texts.yourTurn}
          onButton={onPlay}
          others={[
            { icon: 'restart', label: texts.watchAgain, onUse: () => setRound(round + 1) },
            { icon: 'back', label: texts.back, onUse: onQuit },
          ]}
        >
          <p className="briefing">{texts.lessonOver}</p>
          <Medals earned={summary.medals} />
        </Panel>
      )}
    </>
  )
}
