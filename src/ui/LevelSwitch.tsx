import type { Play } from '../game/play'
import { texts } from '../i18n/texts'
import { ToolButton } from './ToolButton'

interface Props {
  play: Play
  viewed: number
  levels: number
}

export const LevelSwitch = ({ play, viewed, levels }: Props) => {
  if (levels < 2) return null
  return (
    <div className="tools levels">
      <ToolButton icon="down" label={texts.levelDown} disabled={viewed === 0} onUse={() => play.viewLevel(viewed - 1)} />
      <span>{texts.level(viewed)}</span>
      <ToolButton icon="up" label={texts.levelUp} disabled={viewed === levels - 1} onUse={() => play.viewLevel(viewed + 1)} />
    </div>
  )
}
