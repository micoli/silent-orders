import type { Message, Protocol, Transport, TransportHandlers } from '@micoli/p2p-game'

type Wire<P extends Protocol> = { from: string; to?: string } & ({ hello: true; answer: boolean } | { bye: true } | { message: Message<P> })

const BEAT_MS = 1000
const SILENCE_MS = 4000

// Between the tabs of one browser, to try a shared game without any network. Development only.
export const createTabsTransport = <P extends Protocol>(code: string): Transport<P> => {
  const id = crypto.randomUUID()
  const channel = new BroadcastChannel(`silent-orders-${code}`)
  // When each was last heard.
  const peers = new Map<string, number>()
  const post = (wire: Wire<P>) => channel.postMessage(wire)
  let beating: ReturnType<typeof setInterval> | undefined
  const leave = () => {
    clearInterval(beating)
    post({ from: id, bye: true })
    channel.close()
  }
  addEventListener('pagehide', leave)
  return {
    selfId: () => Promise.resolve(id),
    listen: (handlers: TransportHandlers<P>) => {
      channel.onmessage = ({ data }: MessageEvent<Wire<P>>) => {
        if (data.to && data.to !== id) return
        const known = peers.has(data.from)
        if ('bye' in data) return void (peers.delete(data.from) && handlers.peerLeave(data.from))
        if (known) peers.set(data.from, performance.now())
        if ('message' in data) return handlers.message(data.message, data.from)
        if (data.answer) post({ from: id, to: data.from, hello: true, answer: false })
        if (known) return
        peers.set(data.from, performance.now())
        handlers.peerJoin(data.from)
      }
      post({ from: id, hello: true, answer: true })
      // A tab closed at once says no goodbye.
      beating = setInterval(() => {
        post({ from: id, hello: true, answer: false })
        for (const [peer, heard] of peers) if (performance.now() - heard > SILENCE_MS && peers.delete(peer)) handlers.peerLeave(peer)
      }, BEAT_MS)
    },
    send: (message, to) => post({ from: id, to, message }),
    leave: () => {
      removeEventListener('pagehide', leave)
      leave()
    },
  }
}
