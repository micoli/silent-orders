import { texts } from '../i18n/texts'

interface Props {
  level: number
  on: boolean
  // How many specialists are there.
  crew: number
  onUse: () => void
}

export const LevelButton = ({ level, on, crew, onUse }: Props) => {
  const name = texts.level(level)
  return (
    <button className={on ? 'on' : ''} aria-pressed={on} aria-label={crew ? texts.levelWithTeam(name, crew) : name} onClick={onUse}>
      {name}
      {crew > 0 && (
        <span className="crew">
          {Array.from({ length: crew }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      )}
    </button>
  )
}
