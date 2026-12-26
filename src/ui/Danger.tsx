import { texts } from '../i18n/texts'
import { MISSIONS } from '../shared/mission/missions'

const MOST = 5

export const Danger = ({ rank }: { rank: number }) => {
  const level = 1 + Math.floor((rank * MOST) / MISSIONS.length)
  return (
    <span className="danger" role="img" aria-label={`${texts.danger} ${level}/${MOST}`}>
      {Array.from({ length: MOST }, (_, i) => (
        <i key={i} className={i < level ? 'on' : ''} />
      ))}
    </span>
  )
}
