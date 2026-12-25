import { texts } from '../i18n/texts'
import { MEDALS, type Medal } from '../shared/world/medals'

const ICONS: Record<Medal, string> = { fast: '⏱️', ghost: '👻', bloodless: '🕊️' }

interface Props {
  earned: Medal[]
  // Only the icons.
  small?: boolean
}

export const Medals = ({ earned, small = false }: Props) => (
  <span className={`medals ${small ? 'small' : ''}`}>
    {MEDALS.map((medal) => (
      <span key={medal} className={earned.includes(medal) ? '' : 'missed'} title={texts.medals[medal]}>
        {ICONS[medal]}
        {!small && <small>{texts.medals[medal]}</small>}
      </span>
    ))}
  </span>
)
