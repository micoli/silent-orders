import type { Channel } from './catalog'

export const CHANNELS: Channel[] = ['effects', 'voices', 'ambience']

export const TALKERS = ['guards', 'team'] as const
export type Talker = (typeof TALKERS)[number]
// Nothing, only what matters, or everything.
export const TALK_LEVELS = ['none', 'little', 'all'] as const
export type TalkLevel = (typeof TALK_LEVELS)[number]

export interface SoundSettings {
  muted: boolean
  // From 0 to 1.
  volumes: Record<Channel, number>
  talk: Record<Talker, TalkLevel>
  // Whether steps and guards' voices only carry a short way around the team.
  localized: boolean
}

const KEY = 'silent-orders/sound'
const USUAL: SoundSettings = {
  muted: false,
  volumes: { effects: 0.8, voices: 0.8, ambience: 0.6 },
  talk: { guards: 'little', team: 'little' },
  localized: true,
}

const isShare = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 1

const isTalkLevel = (value: unknown): value is TalkLevel => TALK_LEVELS.some((level) => level === value)

export const readSettings = (kept: string | null): SoundSettings => {
  try {
    const { muted, volumes, talk, localized } = JSON.parse(kept ?? '{}') ?? {}
    return {
      muted: muted === true,
      volumes: Object.fromEntries(
        CHANNELS.map((channel) => [channel, isShare(volumes?.[channel]) ? volumes[channel] : USUAL.volumes[channel]]),
      ) as SoundSettings['volumes'],
      talk: Object.fromEntries(
        TALKERS.map((talker) => [talker, isTalkLevel(talk?.[talker]) ? talk[talker] : USUAL.talk[talker]]),
      ) as SoundSettings['talk'],
      localized: localized !== false,
    }
  } catch {
    return USUAL
  }
}

const load = (): SoundSettings => {
  try {
    return readSettings(localStorage.getItem(KEY))
  } catch {
    return USUAL
  }
}

const listeners = new Set<() => void>()
let current: SoundSettings | null = null

export const soundSettings = (): SoundSettings => (current ??= load())

export const onSettings = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const changeSettings = (change: Partial<SoundSettings>): void => {
  current = { ...soundSettings(), ...change }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // Still applied until the game is closed.
  }
  for (const listener of listeners) listener()
}
