import { language } from '../i18n/texts'
import { type NarratedPart, narrationOf } from '../sound/narration'
import { NarrationPlayer } from './NarrationPlayer'

export const Narration = ({ mission, part }: { mission: string; part: NarratedPart }) => {
  const file = narrationOf(mission, part, language)
  return file && <NarrationPlayer key={file} file={file} />
}
