import { type Ambience, REST } from './ambience'
import type { AnimalName } from './catalog'
import type { Place } from './cues'
import type { Speaker } from './speaker'

const between = ([least, most]: [number, number]) => least + Math.random() * (most - least)

const WIND = 0.12
// How far from the centre of the view they come from, in cells.
const AWAY: [number, number] = [7, 16]
const HEIGHT: Partial<Record<AnimalName, number>> = { bird: 5, owl: 5 }

// Plays the ambience of a place around whoever listens.
export class SurroundingCalls {
  private readonly left: Map<AnimalName, number>

  constructor(
    private readonly speaker: Speaker,
    private readonly ambience: Ambience,
  ) {
    this.left = new Map(ambience.calls.map((name) => [name, between([1, REST[name][1] / 2])]))
  }

  advance(seconds: number, centre: Place): void {
    this.speaker.setDrone('wind', this.ambience.wind ? WIND : 0)
    for (const [name, left] of this.left) {
      if (left > seconds) {
        this.left.set(name, left - seconds)
        continue
      }
      this.left.set(name, between(REST[name]))
      const angle = Math.random() * 2 * Math.PI
      const away = between(AWAY)
      this.speaker.play(name, {
        x: centre.x + Math.cos(angle) * away,
        y: centre.y + Math.sin(angle) * away,
        z: centre.z + (HEIGHT[name] ?? 0),
      })
    }
  }
}
