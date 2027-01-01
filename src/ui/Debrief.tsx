import type { ReactNode } from 'react'
import type { PlayState } from '../game/play'
import { language, texts } from '../i18n/texts'
import type { MissionJson } from '../shared/mission/schema'
import { Medals } from './Medals'
import { Panel, type PanelAction } from './Panel'

interface Props {
  mission: MissionJson
  summary: NonNullable<PlayState['summary']>
  won: boolean
  // Absent when only the host may.
  onReplay?: () => void
  // Absent without a save to go back to.
  onBrowse?: () => void
  onQuit: () => void
  // What can be done with the game just won.
  replayActions?: PanelAction[]
  children?: ReactNode
}

export const Debrief = ({ mission, summary, won, onReplay, onBrowse, onQuit, replayActions = [], children }: Props) => (
  <Panel
    title={mission.name[language]}
    reference={texts.debrief}
    button={onReplay ? texts.replay : texts.waitingHost}
    onButton={onReplay}
    others={[
      ...replayActions,
      ...(onBrowse ? [{ icon: 'load' as const, label: texts.saves, onUse: onBrowse }] : []),
      { icon: 'back', label: texts.back, onUse: onQuit },
    ]}
  >
    <p className={`stamp big ${won ? 'won' : ''}`}>{won ? texts.won : texts.lost}</p>
    <ul className="report">
      {texts.summary(summary).map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
    {won && <Medals earned={summary.medals} />}
    {children}
  </Panel>
)
