import * as THREE from 'three'
import type { Guard } from '../shared/world/guard'
import type { World } from '../shared/world/world'
import { RadioWatch } from '../sound/radio'

const SIZE = 64
// Seconds a sign stays, as the world goes.
const SECONDS = 2.5
const POOL = 8
const HEIGHT = 2.6

// Waves on both sides of who calls, on one side only of who receives.
const signTexture = (calls: boolean): THREE.CanvasTexture => {
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE })
  const pen = canvas.getContext('2d')!
  pen.beginPath()
  pen.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 4, 0, Math.PI * 2)
  pen.fillStyle = calls ? '#ffd08a' : '#10160fcc'
  pen.fill()
  pen.strokeStyle = calls ? '#10160f' : '#ffd08a'
  pen.fillStyle = pen.strokeStyle
  pen.lineWidth = 5
  pen.lineCap = 'round'
  const x = calls ? SIZE / 2 : 20
  pen.beginPath()
  pen.arc(x, SIZE / 2, 4, 0, Math.PI * 2)
  pen.fill()
  for (const radius of [12, 21]) {
    for (const side of calls ? [0, Math.PI] : [0]) {
      pen.beginPath()
      pen.arc(x, SIZE / 2, radius, side - 0.8, side + 0.8)
      pen.stroke()
    }
  }
  return Object.assign(new THREE.CanvasTexture(canvas), { colorSpace: THREE.SRGBColorSpace })
}

interface Sign {
  guard: number
  calls: boolean
  until: number
}

// The radio calls of guards in suits, shown above those the team knows of.
export class RadioSigns {
  readonly group = new THREE.Group()
  private readonly watch = new RadioWatch()
  private signs: Sign[] = []
  private readonly textures = [signTexture(true), signTexture(false)] as const
  private readonly sprites = Array.from({ length: POOL }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true }))
    sprite.renderOrder = 7
    sprite.visible = false
    this.group.add(sprite)
    return sprite
  })

  update(world: World, shown: Guard[], unitsPerPixel: number): void {
    const { time, sightings } = world
    for (const { caller, heard } of this.watch.read(world)) {
      this.signs = this.signs.filter(({ guard }) => guard !== caller.id && !heard.some(({ id }) => id === guard))
      this.signs.push({ guard: caller.id, calls: true, until: time + SECONDS })
      for (const { id } of heard) this.signs.push({ guard: id, calls: false, until: time + SECONDS })
    }
    // Over, or left behind by a save.
    if (this.signs.some(({ until }) => until <= time || until > time + SECONDS)) {
      this.signs = this.signs.filter(({ until }) => until > time && until <= time + SECONDS)
    }
    let used = 0
    for (const { guard, calls } of this.signs) {
      const known = sightings.get(guard)
      const at = known && (known.visible ? shown.find(({ id }) => id === guard) : known)
      const sprite = this.sprites[used]
      if (!at || !sprite) continue
      used++
      sprite.visible = true
      sprite.material.map = this.textures[calls ? 0 : 1]
      sprite.position.set(at.x, at.z + HEIGHT, at.y)
      sprite.scale.setScalar(26 * unitsPerPixel)
    }
    for (let i = used; i < POOL; i++) this.sprites[i]!.visible = false
  }

  dispose(): void {
    for (const texture of this.textures) texture.dispose()
    for (const sprite of this.sprites) sprite.material.dispose()
  }
}
