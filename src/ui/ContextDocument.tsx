import { language, texts } from '../i18n/texts'
import { withoutIntonation } from '../shared/mission/intonation'
import type { MissionJson } from '../shared/mission/schema'
import { Narration } from './Narration'

export const ContextDocument = ({ mission: { id, context } }: { mission: MissionJson }) =>
  context && (
    <section className="context-document">
      <h3>{texts.attachedDocument}</h3>
      <Narration mission={id} part="context" />
      {withoutIntonation(context[language])
        .split('\n\n')
        .map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
    </section>
  )
