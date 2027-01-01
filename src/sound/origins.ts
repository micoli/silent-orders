import { SOUNDS, type SoundName } from './catalog'

export interface Origin {
  source: string
  licence: string
}

const MADE: Origin = { source: 'Made by tools/sounds/effects.py', licence: 'MIT' }
const SPOKEN: Origin = { source: 'Spoken by Kokoro-82M', licence: 'Apache-2.0 model' }

// Recordings that took the place of a sound we made.
const cc0 = (source: string): Origin => ({ source, licence: 'CC0' })
const STEPS = 'TinyWorlds, Different steps (OpenGameArt)'
const FANTOZZI = 'Fantozzi’s Footsteps (OpenGameArt)'
const RECORDED: Partial<Record<SoundName, Origin>> = {
  'step-grass': cc0(STEPS),
  'step-dirt': cc0(STEPS),
  'step-wood': cc0(STEPS),
  'step-sand': cc0(FANTOZZI),
  'step-hard': cc0(FANTOZZI),
  'step-snow': cc0('Corsica_S, 42 Snow and Gravel Footsteps (OpenGameArt)'),
  bird: cc0('BigSoundBank 3474 and 3483'),
  owl: cc0('BigSoundBank 1763 and 1764'),
  cow: cc0('BigSoundBank 2382 and 2383'),
  sheep: cc0('BigSoundBank 2343 and 2344'),
  car: cc0('BigSoundBank 2987 and 2996'),
  bark: cc0('BigSoundBank 2954'),
}

export const originOf = (name: SoundName): Origin => RECORDED[name] ?? (SOUNDS.get(name)!.channel === 'voices' ? SPOKEN : MADE)
