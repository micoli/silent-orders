import { Howler } from 'howler'

const NOISE_SECONDS = 4
const EASE_SECONDS = 0.4

const noiseOf = (context: AudioContext): AudioBufferSourceNode => {
  const buffer = context.createBuffer(1, context.sampleRate * NOISE_SECONDS, context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const source = context.createBufferSource()
  source.buffer = buffer
  source.loop = true
  return source
}

const waver = (context: AudioContext, target: AudioParam, frequency: number, depth: number, type: OscillatorType = 'sine'): void => {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = type
  oscillator.frequency.value = frequency
  gain.gain.value = depth
  oscillator.connect(gain).connect(target)
  oscillator.start()
}

const filterOf = (context: AudioContext, type: BiquadFilterType, frequency: number, q = 1): BiquadFilterNode => {
  const filter = context.createBiquadFilter()
  filter.type = type
  filter.frequency.value = frequency
  filter.Q.value = q
  return filter
}

const buildWind = (context: AudioContext, out: AudioNode): void => {
  const source = noiseOf(context)
  const band = filterOf(context, 'bandpass', 420, 0.8)
  const gusts = context.createGain()
  gusts.gain.value = 0.6
  waver(context, band.frequency, 0.07, 180)
  waver(context, gusts.gain, 0.11, 0.25)
  waver(context, gusts.gain, 0.031, 0.15)
  source.connect(band).connect(gusts).connect(out)
  source.start()
}

const buildSiren = (context: AudioContext, out: AudioNode): void => {
  const horn = context.createOscillator()
  horn.type = 'sawtooth'
  horn.frequency.value = 560
  waver(context, horn.frequency, 0.28, 190)
  horn.connect(filterOf(context, 'lowpass', 1500)).connect(out)
  horn.start()
}

const buildEngine = (context: AudioContext, out: AudioNode): void => {
  const muffled = filterOf(context, 'lowpass', 260, 2)
  for (const frequency of [47, 71]) {
    const cylinder = context.createOscillator()
    cylinder.type = 'sawtooth'
    cylinder.frequency.value = frequency
    waver(context, cylinder.frequency, 0.4, 3)
    cylinder.connect(muffled)
    cylinder.start()
  }
  muffled.connect(out)
}

const buildRotor = (context: AudioContext, out: AudioNode): void => {
  const band = filterOf(context, 'bandpass', 900, 1.2)
  for (const frequency of [212, 219]) {
    const blade = context.createOscillator()
    blade.type = 'sawtooth'
    blade.frequency.value = frequency
    waver(context, blade.frequency, 0.6, 5)
    blade.connect(band)
    blade.start()
  }
  band.connect(out)
}

// Air pushed through ducts, over the hum of a fan.
const buildVent = (context: AudioContext, out: AudioNode): void => {
  const source = noiseOf(context)
  const duct = filterOf(context, 'lowpass', 500, 0.7)
  source.connect(duct).connect(out)
  source.start()
  const fan = context.createOscillator()
  const level = context.createGain()
  fan.frequency.value = 98
  level.gain.value = 0.15
  fan.connect(level).connect(out)
  fan.start()
}

const BUILDERS = { wind: buildWind, siren: buildSiren, engine: buildEngine, rotor: buildRotor, vent: buildVent }
export type DroneName = keyof typeof BUILDERS

// The sounds that go on without a seam, which no compressed file does in every browser.
export class Drones {
  private readonly levels = new Map<DroneName, { gain: GainNode; level: number }>()

  constructor(private readonly context: AudioContext) {}

  set(name: DroneName, level: number): void {
    const drone = this.levels.get(name) ?? (level > 0 ? this.build(name) : null)
    if (!drone || drone.level === level) return
    drone.level = level
    drone.gain.gain.setTargetAtTime(level, this.context.currentTime, EASE_SECONDS)
  }

  private build(name: DroneName) {
    const gain = this.context.createGain()
    gain.gain.value = 0
    gain.connect(Howler.masterGain)
    BUILDERS[name](this.context, gain)
    const drone = { gain, level: 0 }
    this.levels.set(name, drone)
    return drone
  }
}
