import type { Play, PlayState } from '../game/play'
import { Portrait } from './Portrait'

interface Props {
  play: Play
  team: PlayState['team']
  selected: number
}

export const TeamBar = ({ play, team, selected }: Props) => (
  <div className="team">
    {team.map((member, index) => (
      <Portrait key={member.kind} member={member} selected={index === selected} onSelect={() => play.select(index)} />
    ))}
  </div>
)
