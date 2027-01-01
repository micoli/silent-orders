import type { SpecialistKind, WardVoice } from '../shared/mission/schema'
import script from './lines.json'

export type Channel = 'effects' | 'voices' | 'ambience'

export interface Sound {
  channel: Channel
  // How many files there are to choose from, numbered from 1.
  variants: number
  // From 0 to 1.
  volume: number
}

type Row = [variants: number, volume: number]

export type Ground = 'grass' | 'dirt' | 'sand' | 'snow' | 'hard' | 'wood' | 'metal'

const EFFECTS = {
  'step-grass': [2, 0.35],
  'step-dirt': [2, 0.35],
  'step-sand': [3, 0.35],
  'step-snow': [3, 0.35],
  'step-hard': [3, 0.35],
  'step-wood': [3, 0.35],
  'step-metal': [3, 0.35],
  'crawl-soft': [3, 0.22],
  'crawl-hard': [3, 0.22],
  knife: [1, 0.6],
  stun: [1, 0.7],
  fall: [1, 0.6],
  lift: [1, 0.5],
  drop: [1, 0.6],
  cloth: [1, 0.5],
  cut: [2, 0.5],
  'trap-set': [1, 0.5],
  'trap-snap': [1, 0.9],
  throw: [1, 0.4],
  stone: [1, 0.8],
  heal: [1, 0.5],
  take: [1, 0.6],
  'charge-set': [1, 0.6],
  beep: [1, 0.35],
  bark: [2, 0.8],
  pistol: [1, 1],
  rifle: [1, 1],
  explosion: [1, 1],
  swim: [2, 0.25],
  splash: [1, 0.7],
  unlock: [1, 0.6],
  hit: [1, 0.8],
  generator: [1, 0.3],
  radio: [2, 0.2],
  objective: [1, 0.5],
  won: [1, 0.6],
  lost: [1, 0.6],
  railgun: [1, 1],
  pulse: [1, 0.8],
  airlock: [1, 0.6],
  'airlock-lock': [1, 0.7],
  breach: [1, 1],
  hologram: [1, 0.5],
  refill: [1, 0.45],
  'air-low': [1, 0.7],
  'radio-call': [1, 0.5],
  hack: [1, 0.45],
} satisfies Record<string, Row>

const AMBIENCE = {
  bird: [2, 0.4],
  owl: [2, 0.5],
  cow: [2, 0.45],
  sheep: [2, 0.4],
  car: [2, 0.45],
} satisfies Record<string, Row>

export type EffectName = keyof typeof EFFECTS
// Loaded only for a mission of 2350.
export const EFFECTS_OF_2350: ReadonlySet<string> = new Set([
  'railgun',
  'pulse',
  'airlock',
  'airlock-lock',
  'breach',
  'hologram',
  'refill',
  'air-low',
  'radio-call',
  'hack',
])
export type AnimalName = keyof typeof AMBIENCE
export type Situation = keyof (typeof script.specialists)['spy']['lines']
export type GuardSituation = keyof typeof script.guards.lines
export type WardSituation = keyof (typeof script.wards)['man']['lines']
export type SoundName = string

const soundsOf = (channel: Channel, rows: Record<string, Row>): [SoundName, Sound][] =>
  Object.entries(rows).map(([name, [variants, volume]]) => [name, { channel, variants, volume }])

const WHISPER = 0.4
const VOICE = 0.75
const GUARD_VOLUME: Record<GuardSituation, number> = {
  chatter: 0.22,
  puzzled: 0.45,
  shout: 0.7,
  wounded: 0.55,
  mutter: 0.25,
  relieved: 0.25,
}

const takesOf = (situation: string) => (script.takes as Record<string, number>)[situation] ?? 1

const REPLIES = Object.entries(script.specialists).flatMap(([who, { lines }]): [SoundName, Row][] =>
  Object.entries(lines).flatMap(([situation, said]): [SoundName, Row][] => [
    [`${who}-${situation}`, [said.length * takesOf(situation), VOICE]],
    ...(script.whispered.includes(situation) ? [[`${who}-${situation}-low`, [said.length, WHISPER]] as [SoundName, Row]] : []),
  ]),
)

const WARD_TALK = Object.entries(script.wards).flatMap(([voice, { lines }]) =>
  Object.entries(lines).map(([situation, said]): [SoundName, Row] => [`ward-${voice}-${situation}`, [said.length, VOICE]]),
)

export const wardTalkOf = (voice: WardVoice, situation: WardSituation): SoundName => `ward-${voice}-${situation}`

export const GUARD_VOICES = script.guards.voices.length

const GUARD_TALK = script.guards.voices.flatMap((_, i) =>
  Object.entries(script.guards.lines).map(([situation, said]): [SoundName, Row] => [
    `guard${i + 1}-${situation}`,
    [said.length, GUARD_VOLUME[situation as GuardSituation]],
  ]),
)

export const SOUNDS = new Map<SoundName, Sound>([
  ...soundsOf('effects', EFFECTS),
  ...soundsOf('ambience', AMBIENCE),
  ...soundsOf('voices', Object.fromEntries([...REPLIES, ...WARD_TALK, ...GUARD_TALK])),
])

export const fileOf = (name: SoundName, variant: number): string =>
  `sounds/${SOUNDS.get(name)!.channel === 'voices' ? 'voices' : 'effects'}/${name}-${variant}.mp3`

// Null for a specialist who has no voice yet.
export const replyOf = (who: SpecialistKind, situation: Situation, whispered: boolean): SoundName | null => {
  const name = `${who}-${situation}`
  if (whispered && SOUNDS.has(`${name}-low`)) return `${name}-low`
  return SOUNDS.has(name) ? name : null
}

export const guardTalkOf = (guard: number, situation: GuardSituation): SoundName => `guard${(guard % GUARD_VOICES) + 1}-${situation}`
