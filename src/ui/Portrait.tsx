import { airStateOf, isAirShown } from '../game/air'
import type { PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import type { Faction, MissionJson } from '../shared/mission/schema'
import { AIR } from '../shared/world/rules'
import { Face } from './Face'
import { Icon } from './Icon'
import { abilityIcon } from './iconPaths'
import { useLongPress } from './useLongPress'
import { useSpecialistNames } from './useSpecialistNames'

type Member = PlayState['team'][number]

interface Props {
  member: Member
  era: MissionJson['era']
  faction?: Faction
  selected: boolean
  // First of several selected.
  lead: boolean
  shortcut: number
  // Who plays them, when it is not the only player.
  player?: string
  onSelect: () => void
  onToggle: () => void
}

// Null where there is no vacuum, and for who no longer breathes.
const warningOf = ({ condition, supply }: Member) => (supply === null || condition === 'dead' ? null : airStateOf(supply))

const stateOf = (member: Member) => {
  const { condition, downLeft, level, waiting, wet, adrift, crawling, air, supply, outside } = member
  if (condition === 'dead') return texts.dead
  if (condition === 'down') return texts.down(downLeft)
  const warning = warningOf(member)
  if (warning === 'out') return texts.airOut
  if (warning === 'low') return texts.airLow(Math.round(supply! * 100))
  if (waiting) return texts.waiting
  if (adrift && crawling) return texts.era2350.drifting(Math.ceil(air))
  if (wet && !adrift) return crawling ? texts.underWater(Math.ceil(air)) : texts.swimming
  if (supply !== null && isAirShown(supply, outside)) return texts.airLeft(Math.round(supply * 100))
  if (adrift) return texts.era2350.inSpace
  return level ? texts.level(level) : ''
}

export const Portrait = ({ member, era, faction, selected, lead, shortcut, player, onSelect, onToggle }: Props) => {
  const { kind, uniform, suited, blended, exposure, planned, condition, mine, health, air, supply, outside } = member
  const warning = warningOf(member)
  const isWarned = warning === 'low' || warning === 'out'
  const names = useSpecialistNames()
  const { wasHeld, handlers } = useLongPress(onToggle)
  return (
    <button
      className={`portrait ${selected ? 'on' : ''} ${lead ? 'lead' : ''} ${condition} ${mine ? '' : 'theirs'}`}
      aria-pressed={selected}
      aria-label={[
        names[kind],
        ...(isWarned ? [warning === 'out' ? texts.airOut : texts.airLow(Math.round(supply! * 100))] : []),
        ...(blended ? [texts.blended] : []),
      ].join(', ')}
      {...handlers}
      onClick={(event) => {
        if (wasHeld()) return
        if (event.shiftKey) return onToggle()
        onSelect()
      }}
    >
      <Face kind={uniform === 'officer' ? 'officer' : uniform ? 'patroller' : kind} era={era} faction={faction} suited={suited} />
      <kbd>{shortcut}</kbd>
      {exposure > 0 && (
        <span className="badge exposed">
          <Icon name="sight" />
        </span>
      )}
      {blended && (
        <span className="badge blended">
          <Icon name="crowd" />
        </span>
      )}
      {planned && (
        <span className="badge planned">
          <Icon name={abilityIcon(planned, era)} />
        </span>
      )}
      {isWarned && (
        <span className={`badge breathless ${warning}`}>
          <Icon name={warning === 'out' ? 'airOut' : 'airLow'} />
        </span>
      )}
      <span className="who">
        {names[kind]}
        <small>{player ?? stateOf(member)}</small>
      </span>
      {air < AIR.seconds && (
        <span className="air">
          <span style={{ width: `${(air / AIR.seconds) * 100}%` }} />
        </span>
      )}
      {supply !== null && isAirShown(supply, outside) && (
        <span className={`supply ${warning}`}>
          <span style={{ width: `${supply * 100}%` }} />
        </span>
      )}
      <span className="health">
        <span style={{ width: `${health}%` }} />
      </span>
    </button>
  )
}
