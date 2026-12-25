import * as THREE from 'three'
import type { Guard } from '../shared/world/guard'
import { STUN_SECONDS } from '../shared/world/rules'

const SIGNS = {
  calm: { text: '', color: '#f2eee2' },
  suspicion: { text: '?', color: '#f0c04a' },
  alert: { text: '!', color: '#ff5a3c' },
  search: { text: '…', color: '#ff9a5c' },
}
const SIZE = 64
const STEPS = 16

// The sign above a guard: their state, and a gauge for their detection or for how long they stay stunned.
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

  update({ x, y, z, condition, state, detection, wakesIn, carried }: Guard): void {
    const stunned = condition === 'stunned'
    const { text, color } = stunned ? { text: 'z', color: '#9cc7ff' } : SIGNS[state]
    const gauge = Math.round((stunned ? wakesIn / STUN_SECONDS : detection) * STEPS)
    this.sprite.visible = condition !== 'dead' && (text !== '' || gauge > 0)
    this.sprite.position.set(x, z + (carried ? 2.2 : stunned ? 1 : 1.8), y)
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
