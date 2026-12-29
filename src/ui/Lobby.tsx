import { texts } from '../i18n/texts'
import type { GameSession } from '../net/gameSession'
import type { Snapshot } from '../net/protocol'
import { missionById } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'
import { baseIdOf } from '../shared/mission/variant'
import { BackButton } from './BackButton'
import { ExtraPicker } from './ExtraPicker'
import { Invite } from './Invite'
import { MissionCard } from './MissionCard'
import { MissionList } from './MissionList'
import { SpecialistChoice } from './SpecialistChoice'
import { VariantSwitch } from './VariantSwitch'

interface Props {
  code: string
  session: GameSession
  snapshot: Snapshot
  // The era filtering the list, when it is not the one of the mission.
  era?: MissionJson['era']
  onEra: (era: MissionJson['era']) => void
  onLeave: () => void
}

export const Lobby = ({ code, session, snapshot, era, onEra, onLeave }: Props) => {
  const { players, host, selfId, owners, extra } = snapshot
  const mission = missionById(snapshot.mission)!
  const hosting = host === selfId
  const kinds = [...mission.team.map(({ specialist }) => specialist), ...(extra ? [extra] : [])]
  return (
    <div className="screen lobby">
      <header>
        <BackButton onUse={onLeave} />
        <h1>{texts.room(code)}</h1>
      </header>
      <div className="columns">
        <section>
          <Invite code={code} />
          <h2>{texts.players}</h2>
          <ul>
            {players.map(({ id, name, away }) => (
              <li key={id}>
                {name} <small>{[id === host && texts.hostMark, away && texts.away].filter(Boolean).join(', ')}</small>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <p>{texts.chooseSpecialists}</p>
          <div className="team">
            {kinds.map((specialist) => {
              const owner = players.find(({ id }) => id === owners[specialist])
              return (
                <SpecialistChoice
                  key={specialist}
                  kind={specialist}
                  era={mission.era}
                  owner={owner?.name}
                  mine={owner?.id === selfId}
                  onToggle={() => session.act(owner ? { do: 'give', kind: specialist, to: null } : { do: 'claim', kind: specialist })}
                />
              )
            })}
          </div>
          {hosting && <ExtraPicker mission={mission} chosen={extra} onChoose={(kind) => session.act({ do: 'extra', kind })} />}
          <button className="main" disabled={!hosting} onClick={() => session.act({ do: 'start' })}>
            {hosting ? texts.start : texts.waitStart}
          </button>
          <h2>{texts.chooseMission}</h2>
          {hosting && <VariantSwitch chosen={mission.id} onChoose={(id) => session.act({ do: 'choose', mission: id })} />}
          {hosting ? (
            <MissionList
              chosen={baseIdOf(mission.id)}
              era={era ?? mission.era}
              onEra={onEra}
              onChoose={(id) => session.act({ do: 'choose', mission: id })}
            />
          ) : (
            <MissionCard mission={mission} chosen onChoose={() => {}} />
          )}
        </section>
      </div>
    </div>
  )
}
