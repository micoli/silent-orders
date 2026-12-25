import { texts } from '../i18n/texts'
import { Icon } from './Icon'

export const BackButton = ({ onUse }: { onUse: () => void }) => (
  <button className="back" aria-label={texts.back} onClick={onUse}>
    <Icon name="back" />
  </button>
)
