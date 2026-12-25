import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import { LevelButton } from './LevelButton'

interface Props {
  play: Play
  viewed: number
  levels: number
  team: PlayState['team']
}

export const LevelSwitch = ({ play, viewed, levels, team }: Props) => {
  if (levels < 2) return null
  return (
    <fieldset className="levels" aria-label={texts.viewedLevel}>
      {Array.from({ length: levels }, (_, level) => (
        <LevelButton
          key={level}
          level={level}
          on={level === viewed}
          crew={team.filter((member) => member.level === level).length}
          onUse={() => play.viewLevel(level)}
        />
      ))}
    </fieldset>
  )
}
