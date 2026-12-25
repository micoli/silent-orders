import { texts } from '../i18n/texts'

const MOST = 5

export const Danger = ({ rank }: { rank: number }) => {
  const level = Math.min(MOST, 1 + Math.floor(rank / 4.5))
  return (
    <span className="danger" role="img" aria-label={`${texts.danger} ${level}/${MOST}`}>
      {Array.from({ length: MOST }, (_, i) => (
        <i key={i} className={i < level ? 'on' : ''} />
      ))}
    </span>
  )
}
