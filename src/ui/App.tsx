import { useEffect, useState } from 'react'
import { newCode, showCode } from '../net/identity'
import type { Arrival } from '../net/protocol'
import type { OpenRoom } from '../net/rooms'
import { missionById } from '../shared/mission/missions'
import { type MissionJson, missionSchema } from '../shared/mission/schema'
import { Home } from './Home'
import { Room } from './Room'
import { SoloGame } from './SoloGame'

const isTrying = import.meta.env.DEV && new URLSearchParams(location.search).has('try')

// Loaded only by those who play together.
const loadRooms = () => import('../net/rooms')

export const App = () => {
  const [mission, setMission] = useState<MissionJson | null>(null)
  const [room, setRoom] = useState<OpenRoom | null>(null)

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
  if (mission) return <SoloGame json={mission} onQuit={() => setMission(null)} />
  return <Home onAlone={(id) => setMission(missionById(id) ?? null)} onHost={host} onJoin={join} />
}
