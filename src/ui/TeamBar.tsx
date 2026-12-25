import type { Play, PlayState } from '../game/play'
import type { MissionJson, SpecialistKind } from '../shared/mission/schema'
import { Portrait } from './Portrait'

interface Props {
  play: Play
  era: MissionJson['era']
  team: PlayState['team']
  selected: number
  players?: Partial<Record<SpecialistKind, string>>
}

export const TeamBar = ({ play, era, team, selected, players }: Props) => (
  <div className="team">
    {team.map((member, index) => (
      <Portrait
        key={member.kind}
        member={member}
        era={era}
        shortcut={index + 1}
        selected={index === selected}
        player={players?.[member.kind]}
        onSelect={() => play.select(index)}
      />
    ))}
  </div>
)
