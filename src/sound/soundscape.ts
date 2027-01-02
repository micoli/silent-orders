import { distance } from '../shared/geometry/polygon'
import { compartmentAt, type Mission } from '../shared/mission/compile'
import type { SpecialistKind } from '../shared/mission/schema'
import { heightOf } from '../shared/world/body'
import type { Guard } from '../shared/world/guard'
import { ALARM_SECONDS } from '../shared/world/rules'
import type { World } from '../shared/world/world'
import { ambienceOf } from './ambience'
import {
  EFFECTS_OF_2350,
  type EffectName,
  type GuardSituation,
  guardTalkOf,
  replyOf,
  type Situation,
  SOUNDS,
  type SoundName,
  type WardSituation,
  wardTalkOf,
} from './catalog'
import { type Cue, Cues, type Place } from './cues'
import { EARSHOT, isHeard } from './earshot'
import { GuardTalkPace } from './guardTalkPace'
import { isMuffled, spotAt } from './muffling'
import { gapTo, levelAt } from './reach'
import { ReplyPace } from './replies'
import { soundSettings } from './settings'
import { type Ear, type Speaker, speaker } from './speaker'
import { SurroundingCalls } from './surroundingCalls'

export interface Moment {
  world: World
  ear: Ear
  centre: Place
  seconds: number
  paused: boolean
  // Whether time runs too fast for every step to be heard.
  hurried: boolean
  owns: (kind: SpecialistKind) => boolean
}

const SIREN = { loud: 0.16, quiet: 0.045, loudSeconds: 5 }
const CHATTER_REST = { least: 30, most: 70 }
// Each guard has a pitch of their own, and no two steps are quite the same.
const GUARD_PITCHES = [1, 0.93, 1.06, 0.97, 1.1]
const STEP_SPREAD = 0.12
// Lower than the team's, to tell the two apart.
const GUARD_STEP_PITCH = 0.8
// Machines that hum: how long their sound lasts before it is played over itself, and how far it carries, in cells.
const HUMS: Partial<Record<string, { name: EffectName; seconds: number; reach: number }>> = {
  generator: { name: 'generator', seconds: 3.5, reach: 14 },
  radio: { name: 'radio', seconds: 3.2, reach: 9 },
}
const MOST_HUMS = 2
const VENT_LEVEL = 0.025
// How loud the closest engine or rotor is, and how far it carries.
const ENGINE = { level: 0.14, reach: 18 }
const ROTOR = { level: 0.05, reach: 14 }

// How soon a guard the spy talks to answers.
const ANSWER_SECONDS = 2

const chatterRest = () => CHATTER_REST.least + Math.random() * (CHATTER_REST.most - CHATTER_REST.least)

// All a player hears of a mission. It only looks at the world, and never changes it.
export class Soundscape {
  private readonly cues = new Cues()
  private readonly pace = new ReplyPace()
  private readonly wardPace = new ReplyPace()
  private stopWard: (() => void) | null = null
  private readonly talkPace = new GuardTalkPace()
  private readonly calls: SurroundingCalls
  private readonly hums: { at: Place; name: EffectName; seconds: number; reach: number; left: number }[]
  private readonly stopTalk = new Map<number, () => void>()
  private stopReply: (() => void) | null = null
  private clock = 0
  private untilChatter = chatterRest()
  private silent = true
  private prepared = false
  private broken = false
  // What is looked at, and the walls as they now are, to tell what is muffled.
  private listener: Place = { x: 0, y: 0, z: 0 }
  // The player's own specialists still standing.
  private team: Place[] = []
  private walls: Mission

  constructor(
    private readonly mission: Mission,
    private readonly out: Speaker = speaker,
  ) {
    this.walls = mission
    this.calls = new SurroundingCalls(out, ambienceOf(mission))
    this.hums = mission.levels.flatMap(({ index, furniture }) =>
      furniture.flatMap(({ model, x, y }) => {
        const hum = HUMS[model]
        return hum ? [{ ...hum, at: { x, y, z: heightOf(index) }, left: Math.random() * hum.seconds }] : []
      }),
    )
  }

  update(moment: Moment): void {
    this.attempt(() => this.follow(moment))
  }

  private follow({ world, ear, centre, seconds, paused, hurried, owns }: Moment): void {
    const cues = this.cues.read(world)
    this.prepared ||= this.out.prepare(this.needed())
    this.out.listen(ear)
    this.listener = centre
    this.walls = world.mission
    this.team = world.specialists.filter(({ kind, condition }) => condition === 'up' && owns(kind))
    const over = world.outcome !== 'playing'
    if (paused || over) this.hush()
    for (const cue of cues) if (!hurried || !isStep(cue)) this.play(cue, world, owns)
    if (paused || over) return
    this.silent = false
    this.clock += seconds
    this.calls.advance(seconds, centre)
    this.ring(world.alarmLeft)
    this.hum(seconds, centre)
    this.run(world, centre)
    this.breathe()
    this.chat(world, seconds)
  }

  // What a specialist answers to their own player.
  reply(world: World, kind: SpecialistKind, situation: Situation): void {
    this.attempt(() => this.answer(world, kind, situation))
  }

  // Better a silent game than one that stops.
  private attempt(action: () => void): void {
    if (this.broken) return
    try {
      action()
    } catch (error) {
      this.broken = true
      console.error('The sound stopped working', error)
    }
  }

  private answer(world: World, kind: SpecialistKind, situation: Situation): void {
    if (!this.pace.allows(situation, this.clock, soundSettings().talk.team)) return
    const name = replyOf(kind, situation, isWhispering(world, kind))
    if (!name) return
    this.stopReply?.()
    this.stopReply = this.out.play(name, null)
  }

  dispose(): void {
    this.silent = false
    this.attempt(() => this.hush())
  }

  private needed(): SoundName[] {
    const { calls } = ambienceOf(this.mission)
    const wards = this.mission.wards.map(({ voice }) => `ward-${voice}`)
    const speaking = ['guard', ...wards, ...this.mission.team.map(({ specialist }) => specialist)]
    return [...SOUNDS]
      .filter(([name, { channel }]) => {
        if (channel === 'effects') return this.mission.era === '2350' || !EFFECTS_OF_2350.has(name)
        return channel === 'ambience' ? calls.some((call) => call === name) : speaking.some((who) => name.startsWith(who))
      })
      .map(([name]) => name)
  }

  private hush(): void {
    if (this.silent) return
    this.silent = true
    this.out.silence()
  }

  private play(cue: Cue, world: World, owns: Moment['owns']): void {
    if (cue.kind === 'sound') {
      const pitch = cue.gait === 'guard' ? GUARD_STEP_PITCH : 1
      const rate = isStep(cue) ? pitch * (1 + (Math.random() - 0.5) * STEP_SPREAD) : 1
      const muffled = !cue.direct && !!cue.at && this.isMuffled(cue.at)
      // One's own steps would always be next to oneself, so they are heard from what is looked at.
      const listeners = cue.gait === 'team' ? [this.listener] : this.team
      const gap = cue.gait && cue.at ? this.gapOf(listeners, cue.at) : undefined
      return void this.out.play(cue.name, cue.at, rate, muffled, gap)
    }
    if (cue.kind === 'cry') return this.cry(cue.guard, cue.at)
    if (cue.kind === 'talk') return this.talk(cue.guard, cue.situation, cue.at)
    if (cue.kind === 'ward') return this.wardSays(cue.group, cue.situation, cue.at)
    if (cue.situation === 'done' && !owns(cue.who)) return
    this.answer(world, cue.who, cue.situation)
  }

  private wardSays(group: number, situation: WardSituation, at: Place): void {
    const voice = this.mission.wards[group]?.voice
    if (!voice || !this.wardPace.allows(situation, this.clock, soundSettings().talk.team)) return
    this.stopWard?.()
    this.stopWard = this.out.play(wardTalkOf(voice, situation), at)
  }

  // A guard who has something new to say stops what they were saying.
  private talk(guard: number, situation: GuardSituation, at: Place): void {
    // What is not heard must not hold back what others say.
    if (!this.isInReach(at)) return
    if (this.talkPace.allows(guard, situation, this.clock, soundSettings().talk.guards)) this.speak(guard, situation, at)
  }

  // Repeated as often as the rules say, unlike what guards say.
  private cry(guard: number, at: Place): void {
    if (soundSettings().talk.guards !== 'none') this.speak(guard, 'wounded', at)
  }

  private speak(guard: number, situation: GuardSituation, at: Place): void {
    this.stopTalk.get(guard)?.()
    const pitch = GUARD_PITCHES[guard % GUARD_PITCHES.length]
    const stop = this.out.play(
      guardTalkOf(guard, situation),
      { ...at, z: at.z + 1.5 },
      pitch,
      this.isMuffled(at),
      this.gapOf(this.team, at),
    )
    if (stop) this.stopTalk.set(guard, stop)
  }

  private chat(world: World, seconds: number): void {
    const talkers = world.guards.filter(
      (guard) =>
        guard.condition === 'up' &&
        !guard.machine &&
        guard.kind !== 'dog' &&
        guard.state === 'calm' &&
        isHeard(world, guard) &&
        this.isInReach(guard),
    )
    const entertained = talkers.find((guard) => isListening(world, guard))
    this.untilChatter -= seconds
    if (entertained) this.untilChatter = Math.min(this.untilChatter, ANSWER_SECONDS)
    if (this.untilChatter > 0) return
    this.untilChatter = chatterRest()
    const guard = entertained ?? talkers[Math.floor(Math.random() * talkers.length)]
    if (guard) this.talk(guard.id, 'chatter', guard)
  }

  // Undefined when sounds are not localized, and fade with the distance to the camera.
  private gapOf(listeners: Place[], source: Place): number | undefined {
    return soundSettings().localized ? gapTo(listeners, source) : undefined
  }

  private isInReach(source: Place): boolean {
    const gap = this.gapOf(this.team, source)
    return gap === undefined || levelAt(gap) > 0
  }

  private isMuffled(source: Place): boolean {
    return isMuffled(this.walls, source, this.listener)
  }

  // Ventilation, over a compartment that still has air.
  private breathe(): void {
    if (!this.walls.airRooms) return
    this.out.setDrone('vent', compartmentAt(this.walls, spotAt(this.listener)) === null ? 0 : VENT_LEVEL)
  }

  private ring(left: number): void {
    const level = left > ALARM_SECONDS - SIREN.loudSeconds ? SIREN.loud : left > 0 ? SIREN.quiet : 0
    this.out.setDrone('siren', level)
  }

  private run({ vehicles, guards }: World, centre: Place): void {
    const loudness = (places: Place[], { level, reach }: typeof ENGINE) =>
      level * Math.max(0, ...places.map((place) => 1 - distance(place, centre) / reach))
    this.out.setDrone('engine', loudness(vehicles.filter(({ moving }) => moving), ENGINE)) // biome-ignore format: a call
    this.out.setDrone('rotor', loudness(guards.filter(({ kind, condition }) => kind === 'drone' && condition === 'up'), ROTOR)) // biome-ignore format: a call
  }

  private hum(seconds: number, centre: Place): void {
    for (const hum of this.hums) hum.left -= seconds
    const close = this.hums
      .map((hum) => ({ hum, gap: distance(hum.at, centre) }))
      .filter(({ hum, gap }) => gap <= hum.reach)
      .sort((a, b) => a.gap - b.gap)
      .slice(0, MOST_HUMS)
    for (const { hum } of close) {
      if (hum.left > 0) continue
      hum.left = hum.seconds
      this.out.play(hum.name, hum.at, 1, this.isMuffled(hum.at))
    }
  }
}

const isListening = (world: World, { id }: Guard) =>
  world.specialists.some(({ order, worked }) => order?.do === 'talk' && worked > 0 && 'guard' in order.target && order.target.guard === id)

const isStep = (cue: Cue) => cue.kind === 'sound' && (cue.name.startsWith('step-') || cue.name.startsWith('crawl-'))

// Lying down or close to a guard, one lowers one's voice.
const isWhispering = (world: World, kind: SpecialistKind): boolean => {
  const who = world.specialists.find((each) => each.kind === kind)
  if (!who) return false
  return (
    who.crawling || world.guards.some((guard) => guard.condition === 'up' && Math.hypot(distance(who, guard), who.z - guard.z) <= EARSHOT)
  )
}
