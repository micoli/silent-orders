import { useState } from 'react'
import { helpOf, texts } from '../i18n/texts'
import type { MissionJson } from '../shared/mission/schema'
import { keepRulesOpen, keptRulesOpen } from './rulesFold'

export const Rules = ({ mission, open = false }: { mission: MissionJson; open?: boolean }) => {
  const [kept] = useState(keptRulesOpen)
  return (
    <details className="rules" open={kept ?? open}>
      {/* The click comes before the toggle, and the toggle event also fires for an initially open element. */}
      <summary onClick={(event) => keepRulesOpen(!(event.currentTarget.parentElement as HTMLDetailsElement).open)}>
        {texts.reminders}
      </summary>
      <ul>
        {helpOf(mission).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </details>
  )
}
