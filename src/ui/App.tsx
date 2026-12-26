import { useEffect, useState } from 'react'
import { chosenExtra } from '../game/extraChoice'
import { newCode, showCode } from '../net/identity'
import type { Arrival } from '../net/protocol'
import type { OpenRoom } from '../net/rooms'
import { missionById } from '../shared/mission/missions'
import { type MissionJson, missionSchema } from '../shared/mission/schema'
import { Home } from './Home'
import { Room } from './Room'
import { SoloGame } from './SoloGame'
import { useNewRelease } from './useNewRelease'
import { useReleaseNotes } from './useReleaseNotes'

const isTrying = import.meta.env.DEV && new URLSearchParams(location.search).has('try')

// Loaded only by those who play together.
const loadRooms = () => import('../net/rooms')

export const App = () => {
  const [mission, setMission] = useState<MissionJson | null>(null)
  const [shown, setShown] = useState(false)
  const [room, setRoom] = useState<OpenRoom | null>(null)
  const newRelease = useNewRelease()
  const releaseNotes = useReleaseNotes()

  useEffect(() => {
    if (!isTrying) return
    void fetch('/api/draft')
      .then((response) => response.json())
      .then((data) => setMission(missionSchema.parse(data)))
  }, [])

  const host = async (arrival: Arrival) => {
    const code = newCode()
    const { hostGame } = await loadRooms()
    showCode(code)
    setRoom(hostGame(code, arrival))
  }
  const join = async (code: string, arrival: Arrival) => {
    const { joinGame } = await loadRooms()
    showCode(code)
    setRoom(await joinGame(code, arrival))
  }
  const leave = async () => {
    if (!room) return
    setRoom(null)
    showCode(null)
    await room.leave()
  }

  if (room) return <Room code={room.code} session={room.session} onLeave={leave} />
  const open = (id: string, asLesson: boolean) => {
    setShown(asLesson)
    setMission(missionById(id) ?? null)
  }

  if (mission)
    return (
      <SoloGame
        json={mission}
        extra={isTrying ? null : chosenExtra(mission)}
        shown={shown}
        introduced={!isTrying}
        onQuit={() => setMission(null)}
      />
    )
  return (
    <Home
      onAlone={(id) => open(id, false)}
      onShow={(id) => open(id, true)}
      onHost={host}
      onJoin={join}
      newRelease={newRelease}
      releaseNotes={releaseNotes}
    />
  )
}
