import type { PlayState } from '../game/play'
import { language, texts } from '../i18n/texts'
import type { ObjectiveJson } from '../shared/mission/schema'

interface Props extends Pick<PlayState, 'alarm' | 'sealed' | 'objectives'> {
  goals: ObjectiveJson[]
}

export const Status = ({ alarm, sealed, objectives, goals }: Props) => {
  const ready = objectives.every(({ index, done }) => done || goals[index]!.optional)
  return (
    <div className="status-box">
      {alarm && <p className="status alarm">{texts.alarm}</p>}
      {!alarm && sealed && <p className="status sealed">{texts.sealed}</p>}
      <ul className="status goals">
        {objectives.map(({ index, done }) => (
          <li key={index} className={done ? 'done' : ''}>
            {done ? '✓' : goals[index]!.optional ? '☆' : '○'} {goals[index]!.name[language]}
          </li>
        ))}
        <li className={ready ? 'next' : ''}>○ {texts.objective}</li>
      </ul>
    </div>
  )
}
