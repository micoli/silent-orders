import { Howler } from 'howler'

const GESTURES = ['pointerup', 'touchend', 'keydown'] as const
const CHECK_AFTER_MS = 400

// Howler only learns that the sound is back when it asked for it itself.
type HowlerState = typeof Howler & { state: AudioContextState }

// Safari on iOS may come back from the background silent, even when it claims to be running: its clock then stands still.
// Sound only really comes back on a gesture, which is when it is woken again.
export class AudioClock {
  private stuck = false
  private hidden = false

  constructor() {
    // Howler would put it to sleep after a while without a sound of its own.
    Howler.autoSuspend = false
    // Leaves the music of the player on, and follows the silent switch of an iPhone.
    const { audioSession } = navigator as Navigator & { audioSession?: { type: string } }
    if (audioSession) audioSession.type = 'ambient'
    this.context?.addEventListener('statechange', this.follow)
    document.addEventListener('visibilitychange', this.turn)
    for (const gesture of GESTURES) document.addEventListener(gesture, this.wake, { passive: true })
    this.wake()
  }

  // Null where Web Audio is missing.
  get context(): AudioContext | null {
    return Howler.usingWebAudio ? Howler.ctx : null
  }

  get running(): boolean {
    if (this.hidden) return false
    return !this.context || this.context.state === 'running'
  }

  private follow = (): void => {
    if (this.context?.state === 'running') (Howler as HowlerState).state = 'running'
  }

  private turn = (): void => {
    this.hidden = document.hidden
    if (this.hidden) return void this.context?.suspend().catch(() => undefined)
    this.resume()
    const before = this.context?.currentTime ?? 0
    setTimeout(() => {
      this.stuck = !this.hidden && this.context?.currentTime === before
    }, CHECK_AFTER_MS)
  }

  private wake = (): void => {
    if (this.hidden || (!this.stuck && this.running)) return
    if (!this.stuck) return this.resume()
    this.stuck = false
    this.context
      ?.suspend()
      .catch(() => undefined)
      .then(() => this.resume())
  }

  private resume(): void {
    this.context?.resume().then(this.follow, () => undefined)
  }
}
