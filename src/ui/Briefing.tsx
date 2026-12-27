import { language } from '../i18n/texts'
import { withoutIntonation } from '../shared/mission/intonation'
import type { MissionJson } from '../shared/mission/schema'
import { Narration } from './Narration'

export const Briefing = ({ mission: { id, briefing } }: { mission: MissionJson }) =>
  briefing && (
    <div className="briefing">
      <p>{withoutIntonation(briefing[language])}</p>
      <Narration mission={id} part="briefing" />
    </div>
  )
