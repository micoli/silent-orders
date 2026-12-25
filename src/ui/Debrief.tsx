import type { PlayState } from '../game/play'
import { language, texts } from '../i18n/texts'
import type { MissionJson } from '../shared/mission/schema'
import { Medals } from './Medals'
import { Panel } from './Panel'

interface Props {
  mission: MissionJson
  summary: NonNullable<PlayState['summary']>
  won: boolean
  // Absent when only the host may.
  onReplay?: () => void
  onQuit: () => void
}

export const Debrief = ({ mission, summary, won, onReplay, onQuit }: Props) => (
  <Panel
    title={mission.name[language]}
    reference={texts.debrief}
    button={onReplay ? texts.replay : texts.waitingHost}
    onButton={onReplay}
    others={[{ label: texts.back, onUse: onQuit }]}
  >
    <p className={`stamp big ${won ? 'won' : ''}`}>{won ? texts.won : texts.lost}</p>
    <ul className="report">
      {texts.summary(summary).map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
    {won && <Medals earned={summary.medals} />}
  </Panel>
)
