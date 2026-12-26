import { texts } from '../i18n/texts'
import { TextSizeButton } from './TextSizeButton'

export const TextSizeButtons = () => (
  <div className="text-size" role="group" aria-label={texts.textSize}>
    <TextSizeButton step={-1} label={texts.smallerText} />
    <TextSizeButton step={1} label={texts.largerText} />
  </div>
)
