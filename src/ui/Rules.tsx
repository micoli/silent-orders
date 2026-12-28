import { helpOf, texts } from '../i18n/texts'
import type { MissionJson } from '../shared/mission/schema'

export const Rules = ({ mission, open = false }: { mission: MissionJson; open?: boolean }) => (
  <details className="rules" open={open}>
    <summary>{texts.reminders}</summary>
    <ul>
      {helpOf(mission).map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  </details>
)
