import { LocalHub } from '@micoli/p2p-game'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SharedDriver } from '../game/sharedDriver'
import { compile } from '../shared/mission/compile'
import { TRAINING_YARD } from '../shared/mission/missions'
import { packSnapshot, unpackSnapshot } from './compressedTransport'
import { GameSession } from './gameSession'
import type { GameProtocol, Snapshot } from './protocol'

const ticks = vi.hoisted(() => new Set<() => void>())

vi.mock('@micoli/p2p-game/ticker', () => ({
  startTicker: (_: number, onTick: () => void) => {
    ticks.add(onTick)
    return () => ticks.delete(onTick)
  },
}))
// The real packing goes through gzip streams, outside the fake timers.
vi.mock('@micoli/p2p-game/replicaPacking', () => ({
  packReplica: async (replica: unknown) => JSON.stringify(replica),
  unpackReplica: async (packed: string) => JSON.parse(packed),
}))

const TICK_MS = 50
const pass = async (seconds: number) => {
  for (let i = 0; i < (seconds * 1000) / TICK_MS; i++) {
    for (const tick of ticks) tick()
    await vi.advanceTimersByTimeAsync(TICK_MS)
  }
}

describe('a shared game', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => {
    ticks.clear()
    vi.useRealTimers()
  })

  const hub = () => {
    const network = new LocalHub<GameProtocol>()
    const peer = (name: string, hosting = false, token = name, handheld = false) => {
      const arrival = { name, token, handheld }
      const session = new GameSession(network.connect(name), arrival, hosting ? arrival : null)
      return Object.assign(session, { snap: () => session.latest.snapshot as Snapshot })
    }
    return { network, peer }
  }

  const started = async () => {
    const { network, peer } = hub()
    const alice = peer('Alice', true)
    const bob = peer('Bob')
    await pass(0.2)
    bob.act({ do: 'claim', kind: 'spy' })
    await pass(0.1)
    alice.act({ do: 'start' })
    await pass(0.2)
    return { network, peer, alice, bob }
  }

  it('gives each player specialists, and only theirs obey them', async () => {
    const { alice, bob } = await started()
    const { owners, world } = bob.snap()
    expect(owners.spy).toBe(bob.snap().selfId)
    expect(Object.values(owners).filter((id) => id === alice.snap().selfId)).toHaveLength(2)
    const before = world!.specialists.map(({ x }) => x)
    const to = { level: 0, x: 8, y: 21 }
    bob.act({ do: 'order', kind: 'spy', command: { do: 'walk', to, running: false } })
    bob.act({ do: 'order', kind: 'infiltrator', command: { do: 'walk', to, running: false } })
    await pass(1)
    const moved = alice.snap().world!.specialists.map(({ kind, x }, i) => [kind, x !== before[i]])
    expect(Object.fromEntries(moved)).toEqual({ infiltrator: false, spy: true, sapper: false })
  })

  it('takes along the specialist the host adds', async () => {
    const { peer } = hub()
    const alice = peer('Alice', true)
    const bob = peer('Bob')
    await pass(0.2)
    bob.act({ do: 'extra', kind: 'diver' })
    alice.act({ do: 'extra', kind: 'spy' })
    await pass(0.1)
    expect(bob.snap().extra).toBeNull()
    alice.act({ do: 'extra', kind: 'diver' })
    bob.act({ do: 'claim', kind: 'diver' })
    await pass(0.1)
    alice.act({ do: 'extra', kind: 'marksman' })
    await pass(0.1)
    expect(bob.snap().owners).toEqual({})
    bob.act({ do: 'claim', kind: 'marksman' })
    alice.act({ do: 'start' })
    await pass(0.2)
    alice.act({ do: 'extra', kind: null })
    await pass(0.1)
    expect(bob.snap()).toMatchObject({ extra: 'marksman', owners: { marksman: bob.snap().selfId } })
    expect(bob.snap().world!.specialists.map(({ kind }) => kind)).toEqual(['infiltrator', 'spy', 'sapper', 'marksman'])
  })

  it('ignores what makes no sense, and guests who act as host', async () => {
    const { alice, bob } = await started()
    bob.act({ do: 'order', kind: 'spy', command: { do: 'walk', to: { level: 0, x: 1e9, y: 0 }, running: false } })
    bob.act({ do: 'lobby' })
    bob.act('nonsense' as never)
    await pass(0.2)
    expect(alice.snap().world).not.toBeNull()
    expect(alice.snap().world!.specialists.every(({ moving }) => !moving)).toBe(true)
  })

  it('lets each player plan for their specialists, and anyone launch or stop', async () => {
    const { alice, bob } = await started()
    const world = () => alice.snap().world!
    const [owned, other] = [bob, alice].map((peer) => {
      const { owners, selfId } = peer.snap()
      return world().specialists.find(({ kind }) => owners[kind] === selfId)!.kind
    })
    const crawl = { do: 'crawl' } as const
    bob.act({ do: 'prepare', kind: other!, command: crawl, after: null })
    await pass(0.2)
    expect(world().plan.items).toEqual([])
    bob.act({ do: 'prepare', kind: owned!, command: crawl, after: null })
    alice.act({ do: 'prepare', kind: other!, command: crawl, after: null })
    bob.act({ do: 'meet', after: null })
    await pass(0.2)
    expect(world().plan.items).toHaveLength(3)
    bob.act({ do: 'forgetAll' })
    await pass(0.2)
    expect(world().plan.items).toMatchObject([{ kind: other }, { rendezvous: true }])
    bob.act({ do: 'launch' })
    await pass(0.3)
    expect(world().specialists.find(({ kind }) => kind === other)!.crawling).toBe(true)
    expect(world().specialists.find(({ kind }) => kind === owned)!.crawling).toBe(false)
  })

  it('starts over with the plan or without it, as the host wants', async () => {
    const { alice, bob } = await started()
    const kind = (Object.entries(bob.snap().owners).find(([, id]) => id === bob.snap().selfId)?.[0] ?? '') as 'spy'
    const steps = () => bob.snap().world!.plan.items.length
    bob.act({ do: 'prepare', kind, command: { do: 'crawl' }, after: null })
    await pass(0.2)
    alice.act({ do: 'start', keepPlan: true })
    await pass(0.2)
    expect([bob.snap().round, steps()]).toEqual([2, 1])
    alice.act({ do: 'start', keepPlan: false })
    await pass(0.2)
    expect(steps()).toBe(0)
  })

  it('hands a specialist over', async () => {
    const { alice, bob } = await started()
    bob.act({ do: 'give', kind: 'spy', to: alice.snap().selfId })
    await pass(0.1)
    expect(new Set(Object.values(alice.snap().owners))).toEqual(new Set([alice.snap().selfId]))
    bob.act({ do: 'claim', kind: 'spy' })
    await pass(0.1)
    expect(alice.snap().owners.spy).toBe(alice.snap().selfId)
  })

  it('lets the others take over from a player who is away, and gives the place back', async () => {
    const { network, alice, bob } = await started()
    const id = bob.snap().selfId
    network.disconnect('Bob')
    await pass(0.2)
    expect(alice.snap().players.find((player) => player.id === id)!.away).toBe(true)
    alice.act({ do: 'claim', kind: 'spy' })
    await pass(0.1)
    expect(alice.snap().owners.spy).toBe(alice.snap().selfId)
    network.reconnect('Bob')
    await pass(0.5)
    expect(alice.snap().players.find((player) => player.id === id)!.away).toBe(false)
  })

  it('loads a save only when both players want to', async () => {
    const { alice, bob } = await started()
    await pass(1)
    alice.act({ do: 'save' })
    await pass(3)
    alice.act({ do: 'load', save: 1 })
    await pass(0.2)
    expect(bob.snap().proposal).toEqual({ save: 1, votes: [alice.snap().selfId] })
    expect(bob.snap().world!.time).toBeGreaterThan(3)
    bob.act({ do: 'load', save: 1 })
    await pass(0.2)
    expect(bob.snap().proposal).toBeNull()
    expect(bob.snap().world!.time).toBeLessThan(2)
    expect(bob.snap().world!.saves).toBe(1)
  })

  it('replaces a proposal by the next one, and forgets one nobody wants any more', async () => {
    const { alice, bob } = await started()
    alice.act({ do: 'save' })
    await pass(0.1)
    alice.act({ do: 'save' })
    alice.act({ do: 'load', save: 1 })
    bob.act({ do: 'load', save: 2 })
    await pass(0.2)
    expect(alice.snap().proposal).toEqual({ save: 2, votes: [bob.snap().selfId] })
    bob.act({ do: 'load', save: 2 })
    bob.act({ do: 'load', save: 9 })
    await pass(0.2)
    expect(alice.snap().proposal).toBeNull()
  })

  it('lets anyone rename a save, and only the host delete one', async () => {
    const { alice, bob } = await started()
    bob.act({ do: 'save' })
    bob.act({ do: 'rename', save: 1, name: 'Fence' })
    bob.act({ do: 'remove', save: 1 })
    await pass(0.2)
    expect(alice.snap().saves.saves).toMatchObject([{ id: 1, name: 'Fence' }])
    alice.act({ do: 'remove', save: 1 })
    await pass(0.2)
    expect(bob.snap().saves.saves).toEqual([])
  })

  it('keeps the saves of a mission started over, but not of one left', async () => {
    const { alice, bob } = await started()
    alice.act({ do: 'save' })
    alice.act({ do: 'start' })
    await pass(0.2)
    alice.act({ do: 'save' })
    await pass(0.2)
    expect(bob.snap().saves.saves.map(({ parent }) => parent)).toEqual([null, null])
    alice.act({ do: 'lobby' })
    await pass(0.2)
    expect(bob.snap().saves.saves).toEqual([])
  })

  it('goes on with a computer rather than a phone when the host disappears', async () => {
    const { network, peer } = hub()
    const alice = peer('Alice', true)
    await pass(0.1)
    alice.act({ do: 'extra', kind: 'technician' })
    const phone = peer('Phone', false, 'phone', true)
    await pass(0.1)
    const bob = peer('Bob')
    await pass(0.1)
    alice.act({ do: 'start' })
    await pass(0.2)
    alice.act({ do: 'save' })
    await pass(5)
    const time = bob.snap().world!.time
    network.disconnect('Alice')
    await pass(1)
    expect(bob.latest.error).toBe('hostAway')
    await pass(14)
    expect(bob.hosting).toBe(true)
    expect(phone.latest.error).toBeNull()
    expect(phone.snap().host).toBe(bob.snap().selfId)
    expect(phone.snap().saves.saves).toHaveLength(1)
    expect(phone.snap().world!.specialists.at(-1)!.kind).toBe('technician')
    expect(phone.snap().world!.time).toBeGreaterThan(time - 3)
    const [kind] = Object.entries(phone.snap().owners).find(([, id]) => id === phone.snap().selfId)!
    phone.act({ do: 'order', kind: kind as 'spy', command: { do: 'crawl' } })
    await pass(0.2)
    expect(bob.snap().world!.specialists.find((who) => who.kind === kind)!.crawling).toBe(true)
  })

  it('is drawn by a guest from what the host sends', async () => {
    const { bob } = await started()
    const driver = new SharedDriver(compile(TRAINING_YARD), bob, bob.snap())
    driver.connect()
    const walk = { do: 'order', kind: 'spy', command: { do: 'walk', to: { level: 0, x: 8, y: 21 }, running: false } } as const
    expect(driver.request({ ...walk, kind: 'sapper' })).toBe(false)
    expect(driver.request(walk)).toBe(true)
    await pass(1)
    expect(driver.world.specialists.find(({ kind }) => kind === 'spy')!.x).toBeGreaterThan(5)
    expect(driver.world.targetsFor('sapper', 'charge')).toHaveLength(1)
  })
})

describe('a compressed snapshot', () => {
  it('comes back the same, and much smaller', async () => {
    const { World } = await import('../shared/world/world')
    const { lighten } = await import('./lighten')
    const state = lighten(new World(compile(TRAINING_YARD)).save())
    const packed = await packSnapshot(state)
    expect(await unpackSnapshot(packed)).toEqual(JSON.parse(JSON.stringify(state)))
    expect(packed.length).toBeLessThan(JSON.stringify(state).length / 3)
  })
})
