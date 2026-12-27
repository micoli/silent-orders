import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Play } from '../game/play'
import { SharedDriver } from '../game/sharedDriver'
import type { GameSession } from '../net/gameSession'
import type { Snapshot } from '../net/protocol'
import { compile } from '../shared/mission/compile'
import { withExtra } from '../shared/mission/extra'
import { missionById } from '../shared/mission/missions'
import { HandOver } from './HandOver'
import { MissionScreen } from './MissionScreen'
import { saveName } from './saveName'
import { VoteButton } from './VoteButton'

interface Props {
  session: GameSession
  snapshot: Snapshot
  onLeave: () => void
}

export const SharedMission = ({ session, snapshot, onLeave }: Props) => {
  const [firstRound] = useState(snapshot.round)
  const { driver, play } = useMemo(() => {
    const json = withExtra(missionById(snapshot.mission)!, snapshot.extra)
    const driver = new SharedDriver(compile(json), session, snapshot)
    return { driver, play: new Play(json, driver, snapshot.round === firstRound) }
  }, [session, snapshot.round])
  useEffect(() => driver.connect(), [driver])
  const state = useSyncExternalStore(play.subscribe, play.getState)
  if (import.meta.env.DEV) Object.assign(window, { play })

  const { players, owners, host, selfId, proposal, saves } = snapshot
  const hosting = host === selfId
  const names = Object.fromEntries(
    Object.entries(owners).map(([kind, id]) => {
      const owner = players.find((player) => player.id === id)
      return [kind, owner?.away ? '…' : (owner?.name ?? '')]
    }),
  )
  const others = players.filter(({ id, away }) => id !== selfId && !away)
  const proposed = saves.saves.find(({ id }) => id === proposal?.save)
  return (
    <MissionScreen
      play={play}
      players={names}
      onReplay={hosting ? (keepPlan) => session.act({ do: 'start', keepPlan }) : undefined}
      onQuit={hosting ? () => session.act({ do: 'lobby' }) : onLeave}
      vote={
        proposal &&
        proposed && (
          <VoteButton
            save={saveName(proposed, play.json.objectives)}
            count={proposal.votes.length}
            present={others.length + 1}
            voted={proposal.votes.includes(selfId)}
            onVote={() => play.load(proposal.save)}
          />
        )
      }
      extra={
        <div className="shared">
          <HandOver
            kind={state.team[state.selected]!.kind}
            owner={players.find(({ id }) => id === owners[state.team[state.selected]!.kind])}
            selfId={selfId}
            others={others}
            onAct={(action) => session.act(action)}
          />
        </div>
      }
    />
  )
}
