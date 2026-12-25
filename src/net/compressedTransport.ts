import type { Message, Protocol, Transport, TransportHandlers } from '@micoli/p2p-game'

type Packed = { type: 'snapshot'; packed: string; successor: string | null }

const isPacked = (message: object): message is Packed => 'packed' in message && 'type' in message && message.type === 'snapshot'

const toBase64 = (bytes: Uint8Array) => {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

const fromBase64 = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0))

const through = async (bytes: BlobPart, transform: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(transform)).arrayBuffer())

export const packSnapshot = async (snapshot: unknown) => toBase64(await through(JSON.stringify(snapshot), new CompressionStream('gzip')))

export const unpackSnapshot = async (packed: string) =>
  JSON.parse(new TextDecoder().decode(await through(fromBase64(packed), new DecompressionStream('gzip'))))

// Sends snapshots compressed, which divides what a host uploads by five or more.
export const compressedTransport = <P extends Protocol>(inner: Transport<P>): Transport<P> => ({
  ...inner,
  listen: (handlers: TransportHandlers<P>) => {
    // Decoding is asynchronous: later messages wait their turn so that snapshots never overtake each other.
    let pending = Promise.resolve()
    let waiting = 0
    const deliver = (message: Message<P>, from: string) => {
      if (!isPacked(message) && waiting === 0) return handlers.message(message, from)
      waiting++
      pending = pending
        .then(async () => {
          if (!isPacked(message)) return handlers.message(message, from)
          const { packed, successor } = message as Packed
          handlers.message({ type: 'snapshot', snapshot: await unpackSnapshot(packed), successor }, from)
        })
        .catch(() => {})
        .finally(() => void waiting--)
    }
    inner.listen({ ...handlers, message: deliver })
  },
  send: (message, target) => {
    if (message.type !== 'snapshot') return inner.send(message, target)
    return packSnapshot(message.snapshot).then((packed) =>
      inner.send({ type: 'snapshot', packed, successor: message.successor } as unknown as Message<P>, target),
    )
  },
})
