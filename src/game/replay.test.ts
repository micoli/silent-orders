import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Click } from '../playtest/player'
import { compile, type Mission } from '../shared/mission/compile'
import { missionById } from '../shared/mission/missions'
import { tickOf } from '../shared/world/journal'
import { TICK_SECONDS } from '../shared/world/rules'
import { LocalDriver } from './localDriver'
import { decodeReplay, encodeReplay, keptReplay, type Replay } from './replay'
import { ReplayDriver } from './replayDriver'

const solutions = import.meta.glob<Click[]>('../playtest/solutions/*.json', { eager: true, import: 'default' })

// Each game is played then watched again: slow on a shared runner.
const REPLAY_MS = 30_000

const SAMPLE = Object.entries(solutions).filter((_, i) => i % 17 === 0)

const missionOf = (path: string): Mission => compile(missionById(path.split('/').at(-1)!.replace('.json', ''))!)

// Plays the clicks as a player would, leaving the game halfway and coming back to it.
const playInTwoSittings = (mission: Mission, clicks: Click[]): LocalDriver => {
  let driver = new LocalDriver(mission)
  let given = 0
  let left = false
  const half = clicks[clicks.length >> 1]!.tick
  for (let i = 0; i < 40_000 && driver.world.outcome === 'playing'; i++) {
    const tick = tickOf(driver.world)
    for (; clicks[given] && clicks[given]!.tick <= tick; given++) {
      const { who, command } = clicks[given]!
      driver.request({ do: 'order', kind: who, command })
    }
    if (!left && tick >= half) {
      driver.request({ do: 'save' })
      driver = new LocalDriver(mission)
      left = true
    }
    driver.advance(TICK_SECONDS)
  }
  return driver
}

const watch = (mission: Mission, { entries, ticks }: Replay): ReplayDriver => {
  const driver = new ReplayDriver(mission, entries, ticks)
  while (!driver.over) driver.advance(1)
  return driver
}

beforeEach(() => {
  const kept = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  })
})

describe('replays', { timeout: REPLAY_MS }, () => {
  it.each(SAMPLE)('shows again a game won in two sittings: %s', (path, clicks) => {
    const mission = missionOf(path)
    const { record, world } = playInTwoSittings(mission, clicks)
    expect(world.outcome).toBe('won')
    expect(keptReplay(mission.id)).toEqual(record)
    const again = watch(mission, record!)
    expect(again.over).toBe('won')
    expect(again.world.specialists).toEqual(world.specialists)
  })

  it('travels in a link', async () => {
    const [path, clicks] = SAMPLE[0]!
    const { record } = playInTwoSittings(missionOf(path), clicks)
    const data = await encodeReplay(record!)
    expect(data).toMatch(/^[\w-]+$/)
    expect(await decodeReplay(data)).toEqual(record)
    expect(await decodeReplay(data.slice(10))).toBeNull()
  })

  it('skips back and forth to the same game', () => {
    const [path, clicks] = SAMPLE[0]!
    const mission = missionOf(path)
    const { record, world } = playInTwoSittings(mission, clicks)
    const driver = new ReplayDriver(mission, record!.entries, record!.ticks)
    driver.seek(0.8)
    driver.seek(0.3)
    expect(driver.progress).toBeCloseTo(0.3, 2)
    driver.seek(1)
    expect(driver.over).toBe('won')
    expect(driver.world.specialists).toEqual(world.specialists)
  })

  it('tells when the game no longer goes as recorded', () => {
    const [path, clicks] = SAMPLE[0]!
    const mission = missionOf(path)
    const { record } = playInTwoSittings(mission, clicks)
    expect(watch(mission, { ...record!, entries: [] }).over).toBe('stale')
  })

  it('records the steps of a plan and the plan taken up from the attempt before', () => {
    const mission = compile(missionById('training-yard')!)
    const [{ kind, x, y, level }] = new LocalDriver(mission).world.specialists as [LocalDriver['world']['specialists'][0]]
    const command = { do: 'walk' as const, to: { level, x: x + 1.2345, y }, running: false }
    const first = new LocalDriver(mission)
    first.request({ do: 'prepare', kind, command, after: null })
    first.abandon()
    const second = new LocalDriver(mission, mission.id, first.world.wholePlan)
    second.request({ do: 'launch' })
    for (let i = 0; i < 100; i++) second.advance(TICK_SECONDS)
    second.request({ do: 'save' })
    const journal = JSON.parse(localStorage.getItem(`silent-orders/saves/${mission.id}`)!).tree.saves.at(-1).journal
    expect(journal.map(({ deed }: { deed: { do: string } }) => deed.do)).toEqual(['takeUp', 'launch'])
  })
})
