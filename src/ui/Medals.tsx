import { texts } from '../i18n/texts'
import { MEDALS, type Medal } from '../shared/world/medals'
import { Icon } from './Icon'

interface Props {
  earned: Medal[]
  // Only the discs.
  small?: boolean
}

export const Medals = ({ earned, small = false }: Props) => (
  <span className={`medals ${small ? 'small' : ''}`}>
    {MEDALS.map((medal) => (
      <span key={medal} className={`medal ${earned.includes(medal) ? '' : 'missed'}`} title={texts.medals[medal]}>
        <i>
          <Icon name={medal} />
        </i>
        {!small && <small>{texts.medals[medal]}</small>}
      </span>
    ))}
  </span>
)
