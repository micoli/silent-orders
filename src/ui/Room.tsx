import { texts } from '../i18n/texts'
import type { GameSession } from '../net/gameSession'
import { Lobby } from './Lobby'
import { Panel } from './Panel'
import { SharedMission } from './SharedMission'
import { useSession } from './useSession'

interface Props {
  code: string
  session: GameSession
  onLeave: () => void
}

export const Room = ({ code, session, onLeave }: Props) => {
  const { snapshot, error } = useSession(session)
  const leave = [{ label: texts.back, onUse: onLeave }]
  return (
    <>
      {snapshot && !snapshot.world && <Lobby code={code} session={session} snapshot={snapshot} onLeave={onLeave} />}
      {snapshot?.world && <SharedMission key={snapshot.round} session={session} snapshot={snapshot} onLeave={onLeave} />}
      {(error || !snapshot) && (
        <Panel title={texts.room(code)} lines={[]} button={error ? texts.errors[error] : texts.connecting} others={leave} />
      )}
    </>
  )
}
