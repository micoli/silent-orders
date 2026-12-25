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
      {alarm && <p className="alert alarm">{texts.alarm}</p>}
      {!alarm && sealed && <p className="alert">{texts.sealed}</p>}
      <ul className="goals">
        {objectives.map(({ index, done }) => (
          <li key={index} className={`${done ? 'done' : ''} ${goals[index]!.optional ? 'optional' : ''}`}>
            {goals[index]!.name[language]}
          </li>
        ))}
        <li className={ready ? 'next' : ''}>{texts.objective}</li>
      </ul>
    </div>
  )
}
