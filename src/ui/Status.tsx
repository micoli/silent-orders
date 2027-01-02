import type { PlayState } from '../game/play'
import { language, texts } from '../i18n/texts'
import type { MissionEvent } from '../shared/mission/events'
import type { ObjectiveJson } from '../shared/mission/schema'
import { RadioMessage } from './RadioMessage'

interface Props extends Pick<PlayState, 'alarm' | 'sealed' | 'objectives' | 'radio'> {
  goals: ObjectiveJson[]
  events?: MissionEvent[]
}

export const Status = ({ alarm, sealed, objectives, goals, radio, events = [] }: Props) => {
  const ready = objectives.every(({ index, done }) => done || goals[index]!.optional)
  return (
    <div className="status-box">
      {alarm && <p className="alert alarm">{texts.alarm}</p>}
      {!alarm && sealed && <p className="alert">{texts.sealed}</p>}
      {radio.map(({ index, seconds }) => (
        <RadioMessage key={index} event={events[index]!} seconds={seconds} />
      ))}
      <ul className="goals">
        {objectives.map(({ index, done, laid }) => (
          <li key={index} className={`${done ? 'done' : ''} ${goals[index]!.optional ? 'optional' : ''}`}>
            {goals[index]!.name[language]} {laid && <small>({texts.chargeLaid})</small>}
          </li>
        ))}
        <li className={ready ? 'next' : ''}>{texts.objective}</li>
      </ul>
    </div>
  )
}
