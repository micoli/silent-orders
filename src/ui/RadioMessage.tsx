import { language, texts } from '../i18n/texts'
import type { MissionEvent } from '../shared/mission/events'

interface Props {
  event: MissionEvent
  seconds: number
}

const countdownOf = (seconds: number) =>
  seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

export const RadioMessage = ({ event, seconds }: Props) => (
  <p className="alert radio" role="status">
    <b>
      {texts.radio} · {countdownOf(seconds)}
    </b>
    {event.message[language]}
  </p>
)
