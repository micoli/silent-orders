import { useEffect, useRef, useState } from 'react'
import { arrivalOf, knownName, newCode } from '../net/identity'
import type { Arrival } from '../net/protocol'
import type { OpenRoom } from '../net/rooms'
import { close, open, swap } from './navigation'

// Loaded only by those who play together.
const loadRooms = () => import('../net/rooms')

const hostRoom = async (code: string, arrival: Arrival) => (await loadRooms()).hostGame(code, arrival)
const joinRoom = async (code: string, arrival: Arrival) => (await loadRooms()).joinGame(code, arrival)

interface Held {
  code: string
  room: Promise<OpenRoom>
}

// Follows the address: enters the room it names, and disconnects once it names none.
export const useRoom = (code: string | null) => {
  const [room, setRoom] = useState<OpenRoom | null>(null)
  const held = useRef<Held | null>(null)
  const closing = useRef<Promise<unknown>>(Promise.resolve())

  const hold = (next: Held) => {
    held.current = next
    void next.room.then((opened) => {
      if (held.current === next) setRoom(opened)
    })
  }
  const release = () => {
    const last = held.current
    held.current = null
    setRoom(null)
    return last?.room
  }

  useEffect(() => {
    if (held.current?.code === code) return
    // The saved game stays, so that coming back finds it.
    const last = release()
    if (last) closing.current = last.then((opened) => opened.session.leave())
    if (!code) return
    // Reached by reloading or going forward: nobody filled the form.
    const name = knownName()
    if (!name) return swap({ screen: 'together' })
    hold({ code, room: closing.current.then(async () => joinRoom(code, await arrivalOf(name))) })
  }, [code])

  const enter = (next: Held) => {
    hold(next)
    open({ screen: 'room', code: next.code })
  }

  return {
    room: room?.code === code ? room : null,
    host: (arrival: Arrival) => {
      const fresh = newCode()
      enter({ code: fresh, room: closing.current.then(() => hostRoom(fresh, arrival)) })
    },
    join: (joined: string, arrival: Arrival) => enter({ code: joined, room: closing.current.then(() => joinRoom(joined, arrival)) }),
    leave: () => {
      const left = release()
      if (left) closing.current = left.then((opened) => opened.leave())
      close({ screen: 'title' })
    },
  }
}
