import { texts } from '../i18n/texts'
import type { GameSession } from '../net/gameSession'
import type { MissionJson } from '../shared/mission/schema'
import { Lobby } from './Lobby'
import { Panel } from './Panel'
import { SharedMission } from './SharedMission'
import { useSession } from './useSession'

interface Props {
  code: string
  session: GameSession
  era?: MissionJson['era']
  onEra: (era: MissionJson['era']) => void
  onLeave: () => void
}

export const Room = ({ code, session, era, onEra, onLeave }: Props) => {
  const { snapshot, error } = useSession(session)
  const leave = [{ icon: 'back' as const, label: texts.back, onUse: onLeave }]
  return (
    <>
      {snapshot && !snapshot.world && <Lobby code={code} session={session} snapshot={snapshot} era={era} onEra={onEra} onLeave={onLeave} />}
      {snapshot?.world && <SharedMission key={snapshot.round} session={session} snapshot={snapshot} onLeave={onLeave} />}
      {(error || !snapshot) && <Panel title={texts.room(code)} button={error ? texts.errors[error] : texts.connecting} others={leave} />}
    </>
  )
}
