import type { Play, PlayState } from '../game/play'
import { Portrait } from './Portrait'

interface Props {
  play: Play
  team: PlayState['team']
  selected: number
}

export const TeamBar = ({ play, team, selected }: Props) => (
  <div className="team">
    {team.map(({ kind, level }, index) => (
      <Portrait key={kind} kind={kind} level={level} selected={index === selected} onSelect={() => play.select(index)} />
    ))}
  </div>
)
