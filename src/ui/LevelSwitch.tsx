import type { Play } from '../game/play'
import { texts } from '../i18n/texts'

interface Props {
  play: Play
  viewed: number
  levels: number
}

export const LevelSwitch = ({ play, viewed, levels }: Props) => {
  if (levels < 2) return null
  return (
    <div className="levels">
      <button aria-label={texts.levelDown} disabled={viewed === 0} onClick={() => play.viewLevel(viewed - 1)}>
        ▼
      </button>
      <span>{texts.level(viewed)}</span>
      <button aria-label={texts.levelUp} disabled={viewed === levels - 1} onClick={() => play.viewLevel(viewed + 1)}>
        ▲
      </button>
    </div>
  )
}
