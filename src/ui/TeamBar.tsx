import type { Play, PlayState } from '../game/play'
import type { Faction, MissionJson, SpecialistKind } from '../shared/mission/schema'
import { Portrait } from './Portrait'

interface Props {
  play: Play
  era: MissionJson['era']
  faction?: Faction
  team: PlayState['team']
  selection: number[]
  players?: Partial<Record<SpecialistKind, string>>
}

export const TeamBar = ({ play, era, faction, team, selection, players }: Props) => (
  <div className="team">
    {team.map((member, index) => (
      <Portrait
        key={member.kind}
        member={member}
        era={era}
        faction={faction}
        shortcut={index + 1}
        selected={selection.includes(index)}
        lead={selection.length > 1 && index === selection[0]}
        player={players?.[member.kind]}
        onSelect={() => play.select(index)}
        onToggle={() => play.toggle(index)}
      />
    ))}
  </div>
)
