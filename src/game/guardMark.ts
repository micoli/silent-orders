import * as THREE from 'three'
import type { Guard } from '../shared/world/guard'
import { STUN_SECONDS } from '../shared/world/rules'

const SIGNS = {
  calm: { text: '', color: '#f2eee2' },
  suspicion: { text: '?', color: '#f0c04a' },
  alert: { text: '!', color: '#ff5a3c' },
  search: { text: '…', color: '#ff9a5c' },
}
const SILENT = { text: '', color: '#ffd08a' }
const CRYING = { text: '!!', color: '#ffd08a' }
const BLINDED = { text: '✕', color: '#9cc7ff' }
const HACKED = { text: '✓', color: '#8fe08a' }
const SIZE = 64
const STEPS = 16

// The sign above a guard: their state, and a gauge for their detection, for their doubt about a uniform or for how long they stay stunned. A tied guard who is awake has none.
export class GuardMark {
  readonly sprite: THREE.Sprite
  private readonly canvas = document.createElement('canvas')
  private readonly texture: THREE.CanvasTexture
  private drawn = ''

  constructor() {
    this.canvas.width = SIZE
    this.canvas.height = SIZE
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texture, depthTest: false, transparent: true }))
    this.sprite.scale.set(1.1, 1.1, 1)
    this.sprite.renderOrder = 5
  }

  update({ x, y, z, condition, state, detection, wakesIn, carried, gagged, hacked, blind }: Guard, doubt: number): void {
    const stunned = condition === 'stunned'
    const crying = condition === 'crying'
    const disabled = condition !== 'up' ? null : blind > 0 ? BLINDED : hacked ? HACKED : null
    const sign = () => {
      if (disabled) return disabled
      if (stunned) return { text: 'z', color: '#9cc7ff' }
      if (crying) return gagged ? SILENT : CRYING
      return SIGNS[state === 'calm' && doubt > 0 ? 'suspicion' : state]
    }
    const { text, color } = sign()
    const gauge = Math.round((stunned ? wakesIn / STUN_SECONDS : crying ? 0 : Math.max(detection, doubt)) * STEPS)
    this.sprite.visible = condition !== 'dead' && (text !== '' || gauge > 0)
    this.sprite.position.set(x, z + (carried ? 2.2 : stunned || crying ? 1 : 1.8), y)
    const key = `${text}${gauge}`
    if (!this.sprite.visible || key === this.drawn) return
    this.drawn = key
    this.draw(text, color, gauge / STEPS)
  }

  private draw(text: string, color: string, share: number): void {
    const pen = this.canvas.getContext('2d')!
    pen.clearRect(0, 0, SIZE, SIZE)
    pen.font = 'bold 44px system-ui, sans-serif'
    pen.textAlign = 'center'
    pen.lineWidth = 7
    pen.strokeStyle = '#10160fcc'
    pen.strokeText(text, SIZE / 2, 42)
    pen.fillStyle = color
    pen.fillText(text, SIZE / 2, 42)
    if (share > 0) {
      pen.fillStyle = '#10160fcc'
      pen.fillRect(6, 50, 52, 11)
      pen.fillStyle = color
      pen.fillRect(8, 52, 48 * share, 7)
    }
    this.texture.needsUpdate = true
  }

  dispose(): void {
    this.texture.dispose()
    this.sprite.material.dispose()
  }
}
