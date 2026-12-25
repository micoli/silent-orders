import type { Play, PlayState } from '../game/play'
import type { SpecialistKind } from '../shared/mission/schema'
import { Portrait } from './Portrait'

interface Props {
  play: Play
  team: PlayState['team']
  selected: number
  players?: Partial<Record<SpecialistKind, string>>
}

export const TeamBar = ({ play, team, selected, players }: Props) => (
  <div className="team">
    {team.map((member, index) => (
      <Portrait
        key={member.kind}
        member={member}
        selected={index === selected}
        player={players?.[member.kind]}
        onSelect={() => play.select(index)}
      />
    ))}
  </div>
)
