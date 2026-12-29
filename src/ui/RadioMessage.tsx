import { language, texts } from '../i18n/texts'
import type { MissionEvent } from '../shared/mission/events'

interface Props {
  event: MissionEvent
  seconds: number
}

export const RadioMessage = ({ event, seconds }: Props) => (
  <p className="alert radio" role="status">
    <b>
      {texts.radio} · {seconds} s
    </b>
    {event.message[language]}
  </p>
)
