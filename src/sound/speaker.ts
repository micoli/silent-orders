import { Howl, Howler } from 'howler'
import { AudioClock } from './audioClock'
import { fileOf, SOUNDS, type SoundName } from './catalog'
import { roomFor, type Voice } from './crowd'
import type { Place } from './cues'
import { type DroneName, Drones } from './drones'
import { levelAt } from './reach'
import { onSettings, soundSettings } from './settings'

export interface Ear extends Place {
  // Where the camera looks, and what is up for it.
  forward: Place
  up: Place
}

interface Playing extends Voice {
  howl: Howl
}

// Beyond this a sound is not worth playing, in cells.
const FURTHEST = 45
// Full volume up to this distance, which is about that of the closest view.
const CLOSE = 5
const DRONE_CHANNEL = { wind: 'ambience', siren: 'effects', engine: 'effects', rotor: 'effects', vent: 'ambience' } as const

const isPhone = () => matchMedia('(pointer: coarse)').matches

// The low-pass and the level of what is muffled.
const MUFFLED = { frequency: 600, level: 0.55 }

// The gain at the end of each sound of howler, which it keeps to itself.
type Inner = Howl & { _soundById?: (id: number) => { _node?: AudioNode } | null }

// The only place that knows howler. Everything stays silent, and nothing fails, where sound does not work.
export class Speaker {
  private readonly howls = new Map<string, Howl>()
  private readonly lastVariant = new Map<SoundName, number>()
  private readonly levels = new Map<DroneName, number>()
  private playing: Playing[] = []
  private ear: Ear | null = null
  private clock: AudioClock | null = null
  private drones: Drones | null = null
  private muffle: AudioNode | null = null
  private readonly muffled = new WeakSet<AudioNode>()

  constructor() {
    const start = () => {
      for (const gesture of ['pointerdown', 'keydown']) removeEventListener(gesture, start, true)
      this.start()
    }
    // Browsers keep the sound off until the player touches something.
    for (const gesture of ['pointerdown', 'keydown']) addEventListener(gesture, start, { capture: true, passive: true })
    onSettings(() => this.applySettings())
  }

  private start(): void {
    // Its own way to unlock the sound replaces the audio context under our feet. The clock takes care of it.
    Howler.autoUnlock = false
    Howler.volume(1)
    this.clock = new AudioClock()
    const { context } = this.clock
    if (context) this.drones = new Drones(context)
    this.applySettings()
  }

  private applySettings(): void {
    if (!this.clock) return
    Howler.mute(soundSettings().muted)
    for (const [name, level] of this.levels) this.setDrone(name, level)
  }

  get ready(): boolean {
    return !!this.clock?.running && !soundSettings().muted
  }

  // Loads sounds before they are needed. Returns whether it could.
  prepare(names: SoundName[]): boolean {
    if (!this.ready) return false
    for (const name of names) for (let i = 1; i <= SOUNDS.get(name)!.variants; i++) this.howlOf(name, i)
    return true
  }

  listen(ear: Ear): void {
    const { ear: last } = this
    if (!this.ready || (last && JSON.stringify(last) === JSON.stringify(ear))) return
    this.ear = ear
    Howler.pos(ear.x, ear.z, ear.y)
    Howler.orientation(ear.forward.x, ear.forward.z, ear.forward.y, ear.up.x, ear.up.z, ear.up.y)
  }

  // Returns how to stop it, null when it is not played. Without a place it comes from everywhere.
  // With a gap, the volume follows it, and the place only tells the direction.
  play(name: SoundName, at: Place | null, rate = 1, muffled = false, gap?: number): (() => void) | null {
    if (!this.ready) return null
    const level = gap === undefined ? 1 : levelAt(gap)
    const distance = gap ?? (at && this.ear ? Math.hypot(at.x - this.ear.x, at.y - this.ear.y, at.z - this.ear.z) : 0)
    if (level === 0 || distance > FURTHEST) return null
    const leaving = roomFor(this.playing, distance)
    if (leaving === null) return null
    if (leaving) this.stop(leaving)
    const { channel, volume: own } = SOUNDS.get(name)!
    const howl = this.howlOf(name, this.pick(name))
    const id = howl.play()
    this.route(howl, id, muffled)
    howl.volume(own * level * soundSettings().volumes[channel], id)
    if (rate !== 1) howl.rate(rate, id)
    const place = at && gap !== undefined ? this.closeTo(at) : at
    if (place) howl.pos(place.x, place.z, place.y, id)
    const playing = { id, howl, distance }
    this.playing.push(playing)
    return () => this.stop(playing)
  }

  // Brought within full volume of the ear, in the same direction.
  private closeTo(at: Place): Place {
    const { ear } = this
    if (!ear) return at
    const share = Math.min(1, CLOSE / Math.hypot(at.x - ear.x, at.y - ear.y, at.z - ear.z))
    return { x: ear.x + (at.x - ear.x) * share, y: ear.y + (at.y - ear.y) * share, z: ear.z + (at.z - ear.z) * share }
  }

  setDrone(name: DroneName, level: number): void {
    this.levels.set(name, level)
    this.drones?.set(name, level * soundSettings().volumes[DRONE_CHANNEL[name]])
  }

  silence(): void {
    for (const each of [...this.playing]) this.stop(each)
    for (const name of this.levels.keys()) this.setDrone(name, 0)
  }

  // Howler reuses its sounds, so each is put back on its way out when no longer muffled.
  private route(howl: Inner, id: number, muffled: boolean): void {
    const context = this.clock?.context
    const node = context && howl._soundById?.(id)?._node
    if (!node || this.muffled.has(node) === muffled) return
    node.disconnect()
    node.connect(muffled ? this.muffleOf(context) : Howler.masterGain)
    if (muffled) this.muffled.add(node)
    else this.muffled.delete(node)
  }

  // A single filter for all of them, which a phone can afford.
  private muffleOf(context: AudioContext): AudioNode {
    if (this.muffle) return this.muffle
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = MUFFLED.frequency
    const level = context.createGain()
    level.gain.value = MUFFLED.level
    filter.connect(level).connect(Howler.masterGain)
    this.muffle = filter
    return filter
  }

  private stop(playing: Playing): void {
    this.playing = this.playing.filter((each) => each !== playing)
    playing.howl.stop(playing.id)
  }

  // Never the same one twice in a row.
  private pick(name: SoundName): number {
    const { variants } = SOUNDS.get(name)!
    const last = this.lastVariant.get(name)
    let variant = 1 + Math.floor(Math.random() * (last && variants > 1 ? variants - 1 : variants))
    if (last && variants > 1 && variant >= last) variant++
    this.lastVariant.set(name, variant)
    return variant
  }

  private howlOf(name: SoundName, variant: number): Howl {
    const src = fileOf(name, variant)
    const known = this.howls.get(src)
    if (known) return known
    const howl = new Howl({ src: [import.meta.env.BASE_URL + src] })
    // The rendering that places sounds best costs too much for a phone.
    howl.pannerAttr({
      panningModel: isPhone() ? 'equalpower' : 'HRTF',
      distanceModel: 'inverse',
      refDistance: CLOSE,
      rolloffFactor: 1.2,
      maxDistance: FURTHEST,
      coneInnerAngle: 360,
      coneOuterAngle: 360,
      coneOuterGain: 0,
    })
    for (const event of ['end', 'stop', 'playerror'] as const) {
      howl.on(event, (id: number) => {
        this.playing = this.playing.filter((each) => each.howl !== howl || each.id !== id)
      })
    }
    howl.on('loaderror', () => {
      this.playing = this.playing.filter((each) => each.howl !== howl)
      this.howls.delete(src)
    })
    this.howls.set(src, howl)
    return howl
  }
}

export const speaker = new Speaker()
