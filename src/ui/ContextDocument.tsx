import { language, texts } from '../i18n/texts'
import { withoutIntonation } from '../shared/mission/intonation'
import type { MissionJson } from '../shared/mission/schema'
import { baseIdOf } from '../shared/mission/variant'
import { HistoricalReferences } from './HistoricalReferences'
import { Narration } from './Narration'

export const ContextDocument = ({ mission: { id, context, references } }: { mission: MissionJson }) =>
  context && (
    <section className="context-document">
      <h3>{texts.attachedDocument}</h3>
      <Narration mission={baseIdOf(id)} part="context" />
      {withoutIntonation(context[language])
        .split('\n\n')
        .map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      {references && <HistoricalReferences references={references} />}
    </section>
  )
